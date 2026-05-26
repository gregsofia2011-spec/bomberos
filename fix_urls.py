import os
import re

src_dir = 'src'
pattern = r'\$\{window\.location\.protocol\}//\$\{window\.location\.hostname\}:5000'
replacement = '`http://${window.location.hostname}:5000`'

for root, dirs, files in os.walk(src_dir):
    for file in files:
        if file.endswith('.jsx'):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            # This regex matches the broken pattern even if it has trailing quotes
            new_content = re.sub(r'fetch\(\$\{window\.location\.protocol\}//\$\{window\.location\.hostname\}:5000([^\)]*)\)', 
                                 r'fetch(`http://${window.location.hostname}:5000\1`)', content)
            
            if new_content != content:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f"Fixed {path}")
