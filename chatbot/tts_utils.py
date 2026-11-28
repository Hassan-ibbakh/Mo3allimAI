import os
import re
import shutil
import subprocess
import tempfile
import time
import wave
import base64
from io import BytesIO

try:
    import piper_tts
except ImportError:
    piper_tts = None

_FFMPEG_PATH = shutil.which("ffmpeg")
if not _FFMPEG_PATH:
    # ffmpeg absent du PATH systeme (cas frequent sans droits admin/sudo) :
    # on retombe sur le binaire precompile fourni par le paquet pip
    # imageio-ffmpeg (installe dans le venv, aucun droit particulier requis).
    try:
        import imageio_ffmpeg
        _FFMPEG_PATH = imageio_ffmpeg.get_ffmpeg_exe()
    except Exception as e:
        print(f"[TTS] ffmpeg introuvable (PATH et imageio-ffmpeg) : {e}")
_FFMPEG_AVAILABLE = _FFMPEG_PATH is not None
_ARABIC_RUN_RE = re.compile(r"[\u0600-\u06FF][\u0600-\u06FF\s0-9.,!?؟،:؛\-]*")


class TTSError(Exception):
    pass


def synthesize(text: str, lang: str = None) -> bytes:
    """
    Synthese vocale : genere un WAV (bytes) a partir du texte donne.
    Essaie d'abord Piper (local, hors ligne), puis fallback sur gTTS (online).
    
    lang: 'fr' (francais, defaut), 'ar' (arabe), ou None (auto-detect).
    Retourne : bytes WAV.
    """
    if not text or not text.strip():
        raise TTSError("Texte vide")

    # Auto-detect arabe si pas de langue specifiee
    if lang is None:
        if any('\u0600' <= char <= '\u06FF' for char in text):
            lang = 'ar'
        else:
            lang = 'fr'

    # Tentative 1 : Piper (hors ligne, rapide)
    if piper_tts:
        try:
            return _synthesize_piper(text, lang)
        except Exception as e:
            print(f"[TTS] Piper failed: {e}, trying fallback...")

    # Fallback 2 : gTTS (online)
    try:
        return _synthesize_gtts(text, lang)
    except Exception as e:
        raise TTSError(f"TTS failed (Piper + gTTS): {e}")


def _split_by_script(text: str):
    """Decoupe le texte en segments (texte, 'ar'|'other') selon l'ecriture :
    les passages en alphabet arabe d'un cote, le reste de l'autre. Permet
    de lire chaque segment avec la bonne voix (voir synthesize_multilang)."""
    segments = []
    pos = 0
    for m in _ARABIC_RUN_RE.finditer(text):
        if m.start() > pos:
            segments.append((text[pos:m.start()], "other"))
        segments.append((m.group(), "ar"))
        pos = m.end()
    if pos < len(text):
        segments.append((text[pos:], "other"))
    return [(s.strip(), kind) for s, kind in segments if s.strip()]


def _normalize_to_wav(audio_bytes: bytes) -> bytes:
    """Convertit n'importe quel audio (mp3 ou wav, Piper ou gTTS) vers un
    WAV PCM 16 bits / 22050Hz / mono commun, pour pouvoir concatener
    ensuite plusieurs segments generes par des voix differentes."""
    if not _FFMPEG_AVAILABLE:
        return audio_bytes
    with tempfile.NamedTemporaryFile(suffix=".in") as fin, tempfile.NamedTemporaryFile(suffix=".wav") as fout:
        fin.write(audio_bytes)
        fin.flush()
        subprocess.run(
            [_FFMPEG_PATH, "-y", "-i", fin.name, "-ar", "22050", "-ac", "1", "-f", "wav", fout.name],
            check=True, capture_output=True,
        )
        fout.seek(0)
        return fout.read()


def _silence_frames(nchannels: int, sampwidth: int, framerate: int, duration_seconds: float = 0.5) -> bytes:
    """Genere des frames de silence pur (zeros), au format audio donne,
    pour l'inserer entre deux segments concatenes."""
    n_frames = int(duration_seconds * framerate)
    return b"\x00" * (n_frames * nchannels * sampwidth)


def _concat_wavs(wav_bytes_list) -> bytes:
    """Concatene plusieurs WAV (deja normalises au meme format) en un seul,
    avec un court silence entre chaque segment. Ce silence est ce qui cree
    la pause audible entre un segment arabe et sa traduction (ou plus
    generalement entre deux segments consecutifs de langues differentes) :
    on evite ainsi d'avoir a inserer un caractere de ponctuation dans le
    texte pour "simuler" une pause, ce qui posait probleme (une virgule
    collee juste apres de l'arabe etait lue par la voix arabe elle-meme,
    voir strip_for_speech)."""
    if len(wav_bytes_list) == 1:
        return wav_bytes_list[0]
    out_buffer = BytesIO()
    out_wave = None
    for i, wav_bytes in enumerate(wav_bytes_list):
        with wave.open(BytesIO(wav_bytes), "rb") as w:
            if out_wave is None:
                out_wave = wave.open(out_buffer, "wb")
                out_wave.setnchannels(w.getnchannels())
                out_wave.setsampwidth(w.getsampwidth())
                out_wave.setframerate(w.getframerate())
            elif i > 0:
                out_wave.writeframes(
                    _silence_frames(w.getnchannels(), w.getsampwidth(), w.getframerate())
                )
            out_wave.writeframes(w.readframes(w.getnframes()))
    if out_wave:
        out_wave.close()
    out_buffer.seek(0)
    return out_buffer.read()


def synthesize_multilang(text: str, lang: str = "fr") -> bytes:
    """Synthese vocale consciente du melange de langues : le texte en
    ecriture arabe est lu avec une voix arabe, le reste avec la voix de la
    langue d'interface choisie (lang). Evite qu'un mot arabe fasse basculer
    toute la phrase sur un accent errone, et evite aussi l'inverse (lire
    l'arabe avec l'accent de la langue d'interface).

    Si ffmpeg n'est pas disponible pour normaliser/concatener les
    segments, ou si le texte ne melange pas les ecritures, on retombe sur
    le comportement simple (une seule voix pour tout le texte)."""
    segments = _split_by_script(text)
    if len(segments) <= 1 or not _FFMPEG_AVAILABLE:
        return synthesize(text, lang=lang)

    audio_parts = []
    dropped = 0
    for seg_text, seg_kind in segments:
        seg_lang = "ar" if seg_kind == "ar" else lang
        try:
            raw = _synthesize_with_retry(seg_text, seg_lang)
            audio_parts.append(_normalize_to_wav(raw))
        except Exception as e:
            dropped += 1
            print(f"[TTS] Segment ignore ({seg_lang}) apres relance : {e} -- texte : {seg_text[:40]!r}")
            continue

    if dropped:
        # Symptome connu : si TOUS les segments d'une meme langue echouent
        # a partir d'un certain point (ex: tous les segments arabes), la
        # cause la plus probable est soit une voix Piper manquante pour
        # cette langue (verifier les modeles installes), soit un blocage
        # par limite de requetes de gTTS (trop d'appels reseau rapproches
        # quand un message contient plusieurs segments arabes courts).
        print(f"[TTS] {dropped}/{len(segments)} segment(s) non lu(s) sur cette reponse.")

    if not audio_parts:
        raise TTSError("Aucun segment audio genere")
    return _concat_wavs(audio_parts)


def _synthesize_with_retry(text: str, lang: str, retries: int = 2, delay: float = 0.6) -> bytes:
    """Comme synthesize(), avec une ou deux relances en cas d'echec. Utile
    car le fallback gTTS est en ligne : plusieurs petits segments arabes
    envoyes tres rapidement dans une meme reponse peuvent se heurter a une
    limitation de requetes cote Google, qui se resout souvent en
    patientant une fraction de seconde avant de reessayer."""
    last_error = None
    for attempt in range(retries + 1):
        try:
            return synthesize(text, lang=lang)
        except Exception as e:
            last_error = e
            if attempt < retries:
                time.sleep(delay)
    raise last_error


def _synthesize_piper(text: str, lang: str) -> bytes:
    """
    Utilise Piper pour la synthese vocale locale.
    Necessite : pip install piper-tts
    """
    if not piper_tts:
        raise TTSError("Piper not installed")

    # Mapping des langues Piper (voix locales). Si un modele n'est pas
    # installe, l'appel echoue et le fallback gTTS prend le relais (voir
    # synthesize() ci-dessus) : etendre cette liste est donc sans risque.
    piper_models = {
        'fr': 'fr_FR-tom-medium',
        'ar': 'ar_JO-kareem-medium',
        'en': 'en_US-amy-medium',
        'es': 'es_ES-davefx-medium',
        'it': 'it_IT-riccardo-x_low',
        'de': 'de_DE-thorsten-medium',
        'nl': 'nl_NL-mls-medium',
    }
    model_name = piper_models.get(lang, piper_models['fr'])

    # Genere le WAV
    wav_buffer = BytesIO()
    piper_tts.synthesize_to_file(text, model_name, wav_buffer)
    wav_buffer.seek(0)
    return wav_buffer.read()


def _synthesize_gtts(text: str, lang: str) -> bytes:
    """
    Fallback : utilise gTTS (Google Text-to-Speech, online).
    Necessite : pip install gtts
    """
    try:
        from gtts import gTTS
    except ImportError:
        raise TTSError("gTTS not installed (pip install gtts)")

    tts = gTTS(text=text, lang=lang, slow=False)
    audio_buffer = BytesIO()
    tts.write_to_fp(audio_buffer)
    audio_buffer.seek(0)
    return audio_buffer.read()