"""Change the site's passcode, rebuild and publish.   python tools/passcode.py        (asks for the new code)
                                                      python tools/passcode.py --off  (opens the site to everyone)
Only a salted hash is saved, never the code itself. A new code locks every device again."""
import sys, os, json, hashlib, secrets, getpass, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
N = 300000

def write(lock):
    with open(os.path.join(ROOT, 'src', '0-lock.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('/* passcode check, written by tools/passcode.py; null = open to everyone */\nconst LOCK = ' + json.dumps(lock) + ';\n')

def make(code):
    salt = secrets.token_hex(16)
    return {'salt': salt, 'n': N, 'hash': hashlib.pbkdf2_hmac('sha256', code.strip().translate(AR).encode(), bytes.fromhex(salt), N).hex()}

if __name__ == '__main__':
    if '--off' in sys.argv:
        write(None)
    else:
        a = getpass.getpass('New passcode (hidden while you type): ')
        if len(a.strip()) < 6: sys.exit('Use at least 6 characters. Nothing changed.')
        if a != getpass.getpass('Type it again: '): sys.exit('They do not match. Nothing changed.')
        write(make(a))
    run = lambda *c: subprocess.run(c, cwd=ROOT, check=True)
    run(sys.executable, '-I', 'build.py')
    run('git', 'add', 'src/0-lock.js', 'index.html')
    run('git', 'commit', '-m', 'Update the passcode page', '--', 'src/0-lock.js', 'index.html')
    run('git', 'push')
    print('Done. The site updates in about a minute.')
