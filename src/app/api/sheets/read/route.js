import { NextResponse } from 'next/server';
import { getDb, initDb, formatDbRow, normalizeToYMD } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const url = new URL(request.url);
  const limit = url.searchParams.get('limit');
  const startDate = url.searchParams.get('startDate');
  const endDate = url.searchParams.get('endDate');

  const sql = getDb();
  if (!sql) {
    return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
  }

  try {
    await initDb();
    const numLimit = limit ? parseInt(limit, 10) : 0;
    const neonRows = (!startDate && !endDate && !isNaN(numLimit) && numLimit > 0)
      ? await sql`SELECT * FROM purchases ORDER BY id DESC LIMIT ${Math.max(numLimit * 2, 100)}`
      : await sql`SELECT * FROM purchases ORDER BY id DESC`;

    let allData = (neonRows || []).map(formatDbRow);

    // Sort by normalized date descending, then dailyPurchaseId descending
    allData.sort((a, b) => {
      const dateA = normalizeToYMD(a.date, a.sheetName, a.dailyPurchaseId) || '';
      const dateB = normalizeToYMD(b.date, b.sheetName, b.dailyPurchaseId) || '';
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      const numA = parseInt(a.dailyPurchaseId, 10);
      const numB = parseInt(b.dailyPurchaseId, 10);
      if (!isNaN(numA) && !isNaN(numB)) {
        return numB - numA;
      }
      return (b.dailyPurchaseId || '').localeCompare(a.dailyPurchaseId || '');
    });

    if (startDate && endDate) {
      const normStart = normalizeToYMD(startDate);
      const normEnd = normalizeToYMD(endDate);
      allData = allData.filter(e => {
        const entryDateStr = normalizeToYMD(e.date, e.sheetName, e.dailyPurchaseId);
        return entryDateStr && entryDateStr >= normStart && entryDateStr <= normEnd;
      });
    } else if (limit) {
      const numLimit = parseInt(limit, 10);
      if (!isNaN(numLimit) && numLimit > 0) {
        allData = allData.slice(0, numLimit);
      }
    }

    return NextResponse.json({
      success: true,
      source: 'neon',
      count: allData.length,
      data: allData
    });
  } catch (error) {
    console.error('Neon Read Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
