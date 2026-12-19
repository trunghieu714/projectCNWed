# Chạy ô này trước Bước 5 khi dùng checkpoint SMPL cần chumpy.
import os, subprocess
from pathlib import Path
compat = Path(GVHMR_DIR) / 'sitecustomize.py'
marker = '# MotionAI chumpy compatibility'
if compat.exists() and not compat.read_text().startswith(marker):
    raise RuntimeError('Đã có sitecustomize.py riêng trong GVHMR_DIR. Giữ nguyên tệp đó.')
subprocess.run(['python', '-m', 'pip', 'install', '-q', '--no-build-isolation', '--no-deps', 'chumpy==0.70'], check=True)
compat.write_text(marker + '''
import inspect
import numpy as np
if not hasattr(inspect, 'getargspec'):
    inspect.getargspec = inspect.getfullargspec
for name, value in dict(bool=bool, int=int, float=float, complex=complex, object=object, unicode=str, str=str).items():
    if name not in vars(np):
        setattr(np, name, value)
''', encoding='utf-8')
subprocess.run(['python', '-c', 'import chumpy; print("chumpy OK")'],
               cwd=GVHMR_DIR, env={**os.environ, 'PYTHONPATH': GVHMR_DIR}, check=True)
