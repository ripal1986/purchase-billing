import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';

export async function POST(req) {
  try {
    const { managerUser, managerPass, apmcStart, apmcEnd, directStart, directEnd, bankName, firmName } = await req.json();

    if (!managerUser || !managerPass) {
      return NextResponse.json({ success: false, error: 'Username and password required' }, { status: 400 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
    }

    await initDb();
    const rows = await sql`SELECT value FROM settings WHERE key = 'voucherSettings'`;
    const current = (rows && rows.length > 0)
      ? (typeof rows[0].value === 'string' ? JSON.parse(rows[0].value) : rows[0].value)
      : {};

    const updated = {
      ...current,
      managerUsername: managerUser,
      managerPassword: managerPass,
      ...(apmcStart !== undefined ? { apmcStart } : {}),
      ...(apmcEnd !== undefined ? { apmcEnd } : {}),
      ...(directStart !== undefined ? { directStart } : {}),
      ...(directEnd !== undefined ? { directEnd } : {}),
      ...(bankName !== undefined ? { bankName } : {}),
      ...(firmName !== undefined ? { firmName } : {}),
    };

    await sql`
      INSERT INTO settings (key, value, updated_at)
      VALUES ('voucherSettings', ${JSON.stringify(updated)}, NOW())
      ON CONFLICT (key) DO UPDATE
      SET value = EXCLUDED.value, updated_at = NOW();
    `;

    return NextResponse.json({ success: true, message: 'Manager credentials updated successfully' });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
