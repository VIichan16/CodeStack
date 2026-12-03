// Run only while the application server is stopped (no uploads in progress).
import mysql from 'mysql2/promise';
import { readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
const db = await mysql.createConnection({host:'db',user:'stack',password:'stack_local',database:'codestack'});
try {
    const [rows] = await db.query('select file as filename from lessons union select attachment from lessons union select file from popup');
    const refs = new Set(rows.map(r => r.filename));
    const entries = await readdir('/media', {withFileTypes:true});
    const candidates = entries.filter(e => e.isFile() && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]+$/i.test(e.name) && !refs.has(e.name));
    const apply = process.argv.includes('--apply');
    for (const e of candidates) {
        console.log(apply ? 'Deleting:' : 'Candidate:', e.name);
        if (apply) await unlink(path.join('/media', e.name));
    }
    console.log(`${candidates.length} orphan files; ${apply ? 'cleanup complete' : 'dry run, no files deleted'}`);
} finally { await db.end(); }
