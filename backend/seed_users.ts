import { db } from './src/db/index';
import { hashPassword } from './src/services/authService';

(async () => {
  try {
    const pw = await hashPassword('password123');
    await db.query(
      "INSERT INTO admins (id, name, email, password_hash, role) VALUES ('550e8400-e29b-41d4-a716-446655440000', 'Admin', 'admin@example.com', $1, 'admin') ON CONFLICT (email) DO UPDATE SET password_hash = $1, is_active = true",
      [pw]
    );
    await db.query(
      "INSERT INTO admins (id, name, email, password_hash, role) VALUES ('550e8400-e29b-41d4-a716-446655440001', 'Scanner', 'scanner@example.com', $1, 'scanner') ON CONFLICT (email) DO UPDATE SET password_hash = $1, is_active = true",
      [pw]
    );
    console.log('Users created successfully.');
  } catch (err) {
    console.error('Error creating users:', err);
  } finally {
    process.exit(0);
  }
})();
