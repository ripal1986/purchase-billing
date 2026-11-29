import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';

export async function POST(req) {
  try {
    const { username, password } = await req.json();

    // Admin Credentials
    const adminUser = 'Ripal1986';
    const adminPass = 'Mo@9898838724';

    // Default Manager Credentials
    let helperUser = process.env.HELPER_USERNAME || 'manager';
    let helperPass = process.env.HELPER_PASSWORD || 'manager123';

    let settings = {};

    const sql = getDb();
    if (sql) {
      try {
        await initDb();
        const rows = await sql`SELECT key, value FROM settings WHERE key = 'voucherSettings'`;
        if (rows && rows.length > 0) {
          const vs = typeof rows[0].value === 'string' ? JSON.parse(rows[0].value) : rows[0].value;
          if (vs.managerUsername) helperUser = vs.managerUsername;
          if (vs.managerPassword) helperPass = vs.managerPassword;
          settings = vs;
        }
      } catch (dbErr) {
        console.error('Error reading auth from Neon:', dbErr.message);
      }
    }

    if (username === adminUser && password === adminPass) {
      return NextResponse.json({ success: true, role: 'admin', settings });
    }

    if (username === helperUser && password === helperPass) {
      return NextResponse.json({ success: true, role: 'helper', settings });
    }

    return NextResponse.json({ success: false, error: 'ખોટું યુઝરનેમ અથવા પાસવર્ડ!' }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
