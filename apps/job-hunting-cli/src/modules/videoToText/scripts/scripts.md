# Scripts to run

All the scripts here need the programs installed in the current environment.

## insanely-fast-whisper

### Windows PowerShell (recommended for copy-paste)

**Why one line:** Windows Terminal warns before pasting *multiple lines* (safety feature). A **single line** avoids that prompt and runs correctly in PowerShell.

**PowerShell vs Bash:** PowerShell does **not** use `\` for line continuation; it uses the backtick (`` ` ``). Comment lines between arguments break a continued command—keep flags on one line, or use the optional multi-line block below *without* `#` lines between flags.

#### Copy this (one line — paste in PowerShell)

```powershell
insanely-fast-whisper --model-name "distil-whisper/distil-large-v3" --batch-size 4 --file-name "C:\Users\gabriel.lima\Videos\Captures\ApowerRec\job-interviews-2026\allanta-interview-with-elena-gutierrez\allanta-interview-with-elena-gutierrez_audio_mono_16kHz.wav" --device-id 0 --transcript-path "C:\Users\gabriel.lima\Videos\Captures\ApowerRec\job-interviews-2026\allanta-interview-with-elena-gutierrez\allanta-interview-with-elena-gutierrez_transcripted_diarized.json" --hf-token "<HF_TOKEN>"
```

| Flag | Purpose |
| --- | --- |
| `--model-name` | ASR checkpoint (e.g. `distil-whisper/distil-large-v3`). |
| `--batch-size` | Parallel batches; lower if you hit GPU OOM. |
| `--file-name` | Input audio path or URL. |
| `--device-id` | GPU index, or `"mps"` on Apple Silicon. |
| `--transcript-path` | Output JSON path. |
| `--hf-token` | Hugging Face token for Pyannote diarization (replace `<HF_TOKEN>`). |

#### Optional: multi-line in PowerShell (backticks)

You may still see the multi-line paste warning — choose **Paste anyway** if you use this. Do **not** put `#` comment lines between flags; each continued line must end with `` ` `` (last character on the line).

```powershell
insanely-fast-whisper `
  --model-name "distil-whisper/distil-large-v3" `
  --batch-size 4 `
  --file-name "C:\Users\gabriel.lima\Videos\Captures\ApowerRec\job-interviews-2026\allanta-interview-with-elena-gutierrez\allanta-interview-with-elena-gutierrez_audio_mono_16kHz.wav" `
  --device-id 0 `
  --transcript-path "C:\Users\gabriel.lima\Videos\Captures\ApowerRec\job-interviews-2026\allanta-interview-with-elena-gutierrez\allanta-interview-with-elena-gutierrez_transcripted_diarized.json" `
  --hf-token "<HF_TOKEN>"
```

### Bash / WSL / Git Bash (backslash continuation)

Use `\` only in shells that support it (not Windows PowerShell).

```bash
insanely-fast-whisper \
  --model-name "distil-whisper/distil-large-v3" \
  --batch-size 4 \
  --file-name "/path/to/audio.wav" \
  --device-id 0 \
  --transcript-path "/path/to/output.json" \
  --hf-token "<HF_TOKEN>"
```

### Options (CLI reference)

| Option | Description | Default |
| --- | --- | --- |
| `-h`, `--help` | Show help and exit. | `n/a` |
| `--file-name FILE_NAME` | Path or URL to the audio file. | Required |
| `--device-id DEVICE_ID` | GPU device id or `"mps"` (Apple Silicon). | `0` |
| `--transcript-path TRANSCRIPT_PATH` | Path for transcription output JSON. | `output.json` |
| `--model-name MODEL_NAME` | Pretrained ASR model checkpoint. | `openai/whisper-large-v3` |
| `--task {transcribe,translate}` | Transcribe or translate. | `transcribe` |
| `--language LANGUAGE` | Input language (`None` = auto-detect). | `None` |
| `--batch-size BATCH_SIZE` | Parallel batches; reduce on OOM. | `24` |
| `--flash FLASH` | Flash Attention 2. | `False` |
| `--timestamp {chunk,word}` | Chunk or word timestamps. | `chunk` |
| `--hf-token HF_TOKEN` | HF token for diarization. | `None` |
| `--diarization_model DIARIZATION_MODEL` | Speaker-diarization model. | `pyannote/speaker-diarization` |
| `--num-speakers NUM_SPEAKERS` | Exact speaker count (not with min/max). | `None` |
| `--min-speakers MIN_SPEAKERS` | Minimum speakers for diarization. | `None` |
| `--max-speakers MAX_SPEAKERS` | Maximum speakers for diarization. | `None` |
