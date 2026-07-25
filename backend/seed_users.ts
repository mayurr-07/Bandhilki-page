import { db } from './src/db/index';
import { hashPassword } from './src/services/authService';

(async () => {
  try {
    const pw = await hashPassword('Abhi.b@bandhilki01');
    await db.query(
      "INSERT INTO admins (id, name, email, password_hash, role) VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Abhi', 'abhi.b@bandhilki.in', $1, 'admin') ON CONFLICT (email) DO UPDATE SET password_hash = $1, name = 'Abhi', role = 'admin', is_active = true",
      [pw]
    );
    const scannerPw = await hashPassword('Scanner@bandhilki01');
    await db.query(
      "INSERT INTO admins (id, name, email, password_hash, role) VALUES ('550e8400-e29b-41d4-a716-446655440001', 'Scanner', 'scanner@bandhilki.in', $1, 'scanner') ON CONFLICT (email) DO UPDATE SET password_hash = $1, is_active = true",
      [scannerPw]
    );
    console.log('Users created successfully.');
  } catch (err) {
    console.error('Error creating users:', err);
  } finally {
    process.exit(0);
  }
})();
