"""Build only the public, browser-only edition. No environment or user data is copied."""
from pathlib import Path
import json
import shutil

root = Path(__file__).resolve().parent
out = root / 'dist'
out.mkdir(exist_ok=True)
modules = root / 'node_modules'


def read(path):
    return (root.parent / path).read_text(encoding='utf-8-sig')


def save(name, value):
    (out/name).write_text(value, encoding='utf-8')


assets = {
    'bootstrap/dist/css/bootstrap.min.css': 'bootstrap.css',
    'bootstrap/LICENSE': 'bootstrap-license.txt',
    'pdfjs-dist/legacy/build/pdf.min.mjs': 'pdf.mjs',
    'pdfjs-dist/legacy/build/pdf.worker.min.mjs': 'pdf.worker.mjs',
    'pdfjs-dist/LICENSE': 'pdf-license.txt',
}
for obsolete in ('wllama.js','wllama.wasm','wllama-license.txt'):
    (out/obsolete).unlink(missing_ok=True)
for src, dest in assets.items():
    shutil.copyfile(modules/src, out/dest)
for file in ['app.js','coach.js','analysis.js','endpoint.js']:
    shutil.copyfile(root/file, out/file)
save('pdf-core.js', read('templates/pdf-core.js') + '\nexport {createPdf, savePdf};\n')
pdf_import = "import {createPdf, savePdf} from './pdf-core.js';\n"
save('report-pdf.js', pdf_import + read('templates/report-pdf.js') + '\nexport {reportPdf, reportFilename, downloadReport};\n')
save('resume-pdf.js', pdf_import + read('templates/resume-pdf.js') +
     '\nexport {bindResumeEditor, resumeBlocks, resumeFilename, resumePdf};\n')
base = read('templates/base.html').split('{% if user.is_authenticated %}')[0]
base = base.replace('https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css','./bootstrap.css')
base = base.replace('{% include "style.css" %}', read('templates/style.css') + read('browser-app/browser.css'))
base = base.replace('href="/#','href="#').replace('href="/"','href="#analyze"')
base = base.replace("localStorage.theme||'light'","'light'").replace('localStorage.theme=document','document')
base += '<span class="tag">Browser edition</span></nav></header><main>'
upload = read('templates/upload.html')
start = '<section id="start">' + upload.split('<section id="start">')[1].split('<section hidden id="library">')[0]
start = start.replace('action="/sample/" method="post"', 'id="sample"').replace('{% csrf_token %}', '')
start = start.replace('Scoring and Qwen coaching run on this server. No external AI calls.', 'Your PDF stays in this browser. History lasts for this tab unless you opt to save it.')
start = start.replace('id="upload"', 'id="upload" method="dialog"').replace('name="job_description"', '')
layouts = '<section hidden id="layouts">' + upload.split('<section hidden id="layouts">')[1].split('{% endif %}')[0]
body = read('browser-app/content.html')
save('index.html', base + start + layouts + body + '</main><script type="module" src="./app.js?v=8"></script></body></html>')
skills = read('resumes/services/coach.py').split('SKILLS = """')[1].split('"""')[0].split()
sample = read('resumes/views.py').split('def sample(request):')[1]
fixture = {'skills':skills, 'text':sample.split('"""')[1], 'job':sample.split("job = '")[1].split("'")[0]}
save('data.js', 'export default ' + json.dumps(fixture))
save('.nojekyll','')
assert '{%' not in (out/'index.html').read_text(encoding='utf8')
print('Built browser edition.')
