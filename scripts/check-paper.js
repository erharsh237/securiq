import fs from 'fs';
import path from 'path';

function checkDir(dir, depth) {
  if (depth > 3) return;
  
  let items;
  try {
    items = fs.readdirSync(dir);
  } catch (e) {
    return;
  }
  
  for (let f of items) {
    if (f === 'node_modules' || f === '.git' || f === 'dist' || f === 'ui-dist') continue;
    
    let full = path.join(dir, f);
    
    try {
      if (fs.statSync(full).isDirectory()) {
        checkDir(full, depth + 1);
      } else if (/\.(js|ts|jsx|tsx|mjs|cjs|json|md)$/.test(f)) {
        let c = fs.readFileSync(full, 'utf8');
        if (/Paper5|Paperclip|PaperMate/i.test(c)) {
          console.log('Found in:', full);
        }
      }
    } catch (e) {
      // ignore access errors
    }
  }
}

checkDir('E:/securiq', 0);