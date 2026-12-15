import {randomBytes,pbkdf2Sync} from 'node:crypto';
const password=process.argv[2];if(!password||password.length<12){console.error('Use: node generate-admin-hash.mjs "a-strong-password-of-12-or-more-chars"');process.exit(1)}const salt=randomBytes(16).toString('hex');const hash=pbkdf2Sync(password,Buffer.from(salt,'hex'),210000,32,'sha256').toString('hex');console.log(salt+':'+hash);
