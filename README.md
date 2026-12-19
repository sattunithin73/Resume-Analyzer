# ResumeAI

**[Try the public browser edition](https://sattunithin73.github.io/Resume-Analyzer/)**

Open the sample report or select a searchable PDF. The browser processes the PDF on your device. Reports and chat stay in the tab by default. History can save them in this browser profile, so avoid enabling that option on a shared computer.

Choose **Download report PDF** on a completed report to save a PDF directly. The PDF includes the original filename, score breakdown, missing keywords, strengths and suggested edits. The full resume, job description and chat transcript are excluded.

In **Templates**, choose Classic or Modern, edit the example text, and select **Download resume PDF**. Your browser creates an A4 resume from the current editor content without opening a print dialog. The file excludes app branding, coaching and analysis. Edits last until you reload or leave the page.

Guided practice and report lookups run in the browser. For generative coaching, review **Preview shared context** and check **Use Cloudflare AI for this report**. The site sends your question, selected resume and job text, report details and recent messages to Cloudflare Workers AI. The PDF stays on your device. Review the preview for personal information before sending. Check generated drafts for accuracy.

No AI model download is required. If the free quota runs out, the network fails or the request takes over 12 seconds, the site labels its local fallback answers **Guide**. See [Worker configuration and tests](cloud-coach/README.md).

GitHub Pages serves the public app from the `gh-pages` branch. It has no server accounts or cross-device sync. The Django edition below provides accounts, server-backed reports and a larger model.

## Build and test the browser edition

From the repository root, with Node.js and Python installed, run

    npm ci --prefix browser-app --ignore-scripts
    python browser-app/build.py
    node --test browser-app/check.mjs cloud-coach/check.mjs
    python -m http.server 8080 --bind 127.0.0.1 --directory browser-app/dist

Open http://127.0.0.1:8080/. Only the generated contents of `browser-app/dist` belong on Pages. The build reuses the Django layout, skill list and sample fixture. Browser dependencies include PDF.js and Bootstrap. The Worker accepts browser calls from the published GitHub Pages origin. Local preview uses guided responses.

## Django edition

A Django workspace for PDF review, job matching and private local coaching using Qwen2.5-1.5B-Instruct (Q4_K_M) and llama.cpp. Tested on Windows with Python 3.13.5.

## Run locally

From PowerShell in this folder, use the existing virtual environment and run the last command. For a fresh checkout run all four.

    py -3.13 -m venv venv
    .\venv\Scripts\python.exe -m pip install -r requirements.txt
    .\setup-coach.ps1
    .\run-local.ps1

Open http://127.0.0.1:8030/ and choose Explore sample report or upload a searchable PDF (10 MB, 20 pages maximum). Setup downloads the Windows x64 CPU runtime and about 1.12 GB of model weights once, checks their SHA-256 hashes and stores them under venv/coach. No API account is needed. Leave the launcher running while using the app. To run without coaching, use python manage.py runserver 127.0.0.1:8030 --settings=core.local from the activated environment.

Local mode uses workspace.sqlite3 and media/local with synchronous processing. It does not import existing PostgreSQL data. Restart after changes. Run tests with

    .\venv\Scripts\python.exe manage.py test --settings=core.local

## Using the workspace

- Scores average contact, structure, impact and readability checks with optional exact keyword coverage. These English-language heuristics can miss synonyms and context.
- Local inference uses a private loopback API on 127.0.0.1:8031. The generated token stays under venv/coach. Nothing in the coaching flow uses a paid key. The model sees an excerpt of the resume, job description, scores, and recent conversation. Check claims and numbers in drafts. The small model can miss details. CPU and RAM affect response time.
- Test the running model using `.\venv\Scripts\python.exe -m resumes.live_check` in a second terminal. This uses a synthetic sample with a separate in-memory database.
- Model and runtime sources are [Qwen](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) and [llama.cpp](https://github.com/ggml-org/llama.cpp/releases/tag/b13435).
- History compares overall scores. Sign in from the same session to transfer guest reports to an account. Delete unwanted reports before leaving a guest session. Expired sessions can leave inaccessible stored files and records.
- Edit Classic or Modern templates directly and choose **Download resume PDF** before leaving. Template edits are temporary.
- API writes use a CSRF token from the page and the same cookie session. Upload multipart pdf_file and optional job_description to /api/resumes/upload/. Use the returned id at /api/resumes/<id>/result/ and /api/resumes/<id>/chat/.

See DEPLOYMENT.md for PostgreSQL and Celery. Older project summaries describe the original version.

## Author

Nithin S · Python Full Stack Developer · [GitHub](https://github.com/sattunithin73) · [LinkedIn](https://linkedin.com/in/sattu-nithin-63b00a286)

## License

This project is licensed under the MIT License. The model and runtime are downloaded separately under their own licenses.
