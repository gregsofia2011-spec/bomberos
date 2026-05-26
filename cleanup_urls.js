import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath);
    } else if (file.endsWith('.jsx')) {
      let content = fs.readFileSync(filePath, 'utf8');
      
      // 1. Fix double backticks
      content = content.replace(/``http:\/\/\$\{window\.location\.hostname\}:5000/g, '`http://${window.location.hostname}:5000');
      
      // 2. Fix localhost strings that were missed (like in deletes)
      content = content.replace(/http:\/\/localhost:5000/g, '`http://${window.location.hostname}:5000`');
      
      // 3. Cleanup: If we now have `` `...` ``, fix it
      content = content.replace(/``http:\/\/\$\{window\.location\.hostname\}:5000/g, '`http://${window.location.hostname}:5000');
      
      // 4. Ensure no template literals are nested incorrectly
      // Replace fetch(`http://${window.location.hostname}:5000/api/...`)' with fetch(`http://${window.location.hostname}:5000/api/...`)
      content = content.replace(/fetch\(`http:\/\/\$\{window\.location\.hostname\}:5000([^`]*)`'\)/g, 'fetch(`http://${window.location.hostname}:5000$1`)');

      fs.writeFileSync(filePath, content);
      console.log(`Cleaned up ${filePath}`);
    }
  });
}

walk(srcDir);
