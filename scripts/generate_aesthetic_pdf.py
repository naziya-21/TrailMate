#!/usr/bin/env python3
"""
scripts/generate_aesthetic_pdf.py
Wrapper script that compiles the 2-page editorial, archival travel dossier PDF
via the unified server/services/pdfService.js pipeline.
"""

import os
import sys
import subprocess

def main():
    repo_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    js_script = os.path.join(repo_root, 'scripts', 'generate_aesthetic_pdf.js')
    
    print("[generate_aesthetic_pdf.py] Executing node runner...")
    res = subprocess.run(['node', js_script], cwd=repo_root)
    sys.exit(res.returncode)

if __name__ == '__main__':
    main()
