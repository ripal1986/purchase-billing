import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeToYMD } from '@/lib/db';

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      id,
      sheetName,
      rowIndex,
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
    const parsedId = parseInt(id || rowIndex, 10);
    let updatedRows = [];

    if (!isNaN(parsedId) && parsedId > 0) {
      updatedRows = await sql`
        UPDATE purchases SET
          voucher_id = COALESCE(NULLIF(${voucherId || ''}, ''), voucher_id),
          purchase_type = ${purchaseType},
          date = ${normDate || date || ''},
          daily_purchase_id = ${dailyPurchaseId ? String(dailyPurchaseId) : ''},
          farmer_name = ${farmerName || ''},
          village_name = ${villageName || ''},
          mobile_number = ${mobileNumber || ''},
          variety = ${variety || ''},
          net_weight = ${parseFloat(netWeight) || 0},
          deduction_grams = ${parseFloat(deductionGrams) || 0},
          total_deduction = ${parseFloat(totalDeduction) || 0},
          final_weight = ${parseFloat(finalWeight) || 0},
          purchase_rate = ${parseFloat(purchaseRate) || 0},
          final_amount = ${parseFloat(finalAmount) || 0},
          status = ${status || 'Completed'},
          cash_amount = ${parseFloat(cashAmount) || 0},
          cheque_amount = ${parseFloat(chequeAmount) || 0},
          cheque_number = ${chequeNumber || ''},
          cheque_date = ${chequeDate || ''},
          bank_name = ${bankName || ''},
          items_json = ${typeof itemsJSON === 'string' ? itemsJSON : JSON.stringify(itemsJSON || [])},
          updated_at = NOW()
        WHERE id = ${parsedId}
        RETURNING id;
      `;
    }

    if ((!updatedRows || updatedRows.length === 0) && voucherId) {
      updatedRows = await sql`
        UPDATE purchases SET
          purchase_type = ${purchaseType},
          date = ${normDate || date || ''},
          daily_purchase_id = ${dailyPurchaseId ? String(dailyPurchaseId) : ''},
          farmer_name = ${farmerName || ''},
          village_name = ${villageName || ''},
          mobile_number = ${mobileNumber || ''},
          variety = ${variety || ''},
          net_weight = ${parseFloat(netWeight) || 0},
          deduction_grams = ${parseFloat(deductionGrams) || 0},
          total_deduction = ${parseFloat(totalDeduction) || 0},
          final_weight = ${parseFloat(finalWeight) || 0},
          purchase_rate = ${parseFloat(purchaseRate) || 0},
          final_amount = ${parseFloat(finalAmount) || 0},
          status = ${status || 'Completed'},
          cash_amount = ${parseFloat(cashAmount) || 0},
          cheque_amount = ${parseFloat(chequeAmount) || 0},
          cheque_number = ${chequeNumber || ''},
          cheque_date = ${chequeDate || ''},
          bank_name = ${bankName || ''},
          items_json = ${typeof itemsJSON === 'string' ? itemsJSON : JSON.stringify(itemsJSON || [])},
          updated_at = NOW()
        WHERE voucher_id = ${voucherId}
        RETURNING id;
      `;
    }

    return NextResponse.json({ success: true, source: 'neon', updated: updatedRows?.length || 0 });
  } catch (error) {
    console.error('Update Purchase Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
