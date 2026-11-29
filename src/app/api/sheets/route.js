import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeToYMD } from '@/lib/db';

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      sheetName,
      voucherId,
      date,
      dailyPurchaseId,
      farmerName,
      villageName,
      mobileNumber,
      variety,
      netWeight,
      deductionGrams,
      totalDeduction,
      finalWeight,
      purchaseRate,
      finalAmount,
      status,
      cashAmount,
      chequeAmount,
      chequeNumber,
      chequeDate,
      bankName,
      itemsJSON
    } = body;

    const sheetToUpdate = sheetName || 'APMC';
    const purchaseType = (sheetToUpdate === 'APMC' || sheetToUpdate === 'Sheet1') ? 'APMC' : 'Direct';
    const normDate = normalizeToYMD(date || '', purchaseType, dailyPurchaseId || '');

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
    }

    await initDb();
    const result = await sql`
      INSERT INTO purchases (
        voucher_id, purchase_type, date, daily_purchase_id, farmer_name,
        village_name, mobile_number, variety, net_weight, deduction_grams,
        total_deduction, final_weight, purchase_rate, final_amount, status,
        cash_amount, cheque_amount, cheque_number, cheque_date, bank_name, items_json
      ) VALUES (
        ${voucherId || ''},
        ${purchaseType},
        ${normDate || date || ''},
        ${dailyPurchaseId ? String(dailyPurchaseId) : ''},
        ${farmerName || ''},
        ${villageName || ''},
        ${mobileNumber || ''},
        ${variety || ''},
        ${parseFloat(netWeight) || 0},
        ${parseFloat(deductionGrams) || 0},
        ${parseFloat(totalDeduction) || 0},
        ${parseFloat(finalWeight) || 0},
        ${parseFloat(purchaseRate) || 0},
        ${parseFloat(finalAmount) || 0},
        ${status || 'Pending'},
        ${parseFloat(cashAmount) || 0},
        ${parseFloat(chequeAmount) || 0},
        ${chequeNumber || ''},
        ${chequeDate || ''},
        ${bankName || ''},
        ${typeof itemsJSON === 'string' ? itemsJSON : JSON.stringify(itemsJSON || [])}
      )
      RETURNING id;
    `;

    return NextResponse.json({
      success: true,
      source: 'neon',
      id: result[0]?.id
    });
  } catch (error) {
    console.error('Save Purchase Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
