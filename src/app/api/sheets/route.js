import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeToYMD } from '@/lib/db';

export async function POST(req) {
  try {
    const body = await req.json();
    const {
      sheetName,
      voucherId,
      autoAssignVoucher,
      voucherSeriesStart,
      voucherSeriesEnd,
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
    const todayStr = (normDate || date || '').replace(/-/g, '');

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
    }

    await initDb();

    let finalVoucherId = (voucherId || '').toString().trim();
    let finalDailyId = (dailyPurchaseId || '').toString().trim();

    // Compute next voucherId & dailyPurchaseId in a single fast SQL query if not manually overridden
    if (autoAssignVoucher || !finalDailyId) {
      const startV = parseInt(voucherSeriesStart, 10) || (purchaseType === 'APMC' ? 10001 : 1);
      const endV = parseInt(voucherSeriesEnd, 10) || 999999;
      const dailyPrefix = `PUR-${todayStr}-%`;

      const seqRows = await sql`
        SELECT
          COALESCE(MAX(CASE
            WHEN purchase_type = ${purchaseType}
              AND voucher_id ~ '^[0-9]+$'
              AND voucher_id::bigint >= ${startV}
              AND voucher_id::bigint <= ${endV}
            THEN voucher_id::bigint
          END), ${startV - 1}) AS max_voucher,
          COALESCE(MAX(CASE
            WHEN daily_purchase_id LIKE ${dailyPrefix}
              AND SPLIT_PART(daily_purchase_id, '-', 3) ~ '^[0-9]+$'
            THEN SPLIT_PART(daily_purchase_id, '-', 3)::bigint
          END), 0) AS max_daily
        FROM purchases
      `;

      const maxVoucher = Number(seqRows[0]?.max_voucher ?? (startV - 1));
      const maxDaily = Number(seqRows[0]?.max_daily ?? 0);

      if (autoAssignVoucher || !finalVoucherId) {
        const nextV = maxVoucher + 1;
        if (nextV > endV) {
          return NextResponse.json({
            success: false,
            error: `${purchaseType} સિરીઝ ની રેન્જ પૂરી થઈ ગઈ છે! (છેલ્લો વાઉચર નંબર: ${nextV - 1})`
          }, { status: 400 });
        }
        finalVoucherId = String(nextV);
      }

      if (!finalDailyId) {
        finalDailyId = `PUR-${todayStr}-${String(maxDaily + 1).padStart(3, '0')}`;
      }
    }

    const result = await sql`
      INSERT INTO purchases (
        voucher_id, purchase_type, date, daily_purchase_id, farmer_name,
        village_name, mobile_number, variety, net_weight, deduction_grams,
        total_deduction, final_weight, purchase_rate, final_amount, status,
        cash_amount, cheque_amount, cheque_number, cheque_date, bank_name, items_json
      ) VALUES (
        ${finalVoucherId},
        ${purchaseType},
        ${normDate || date || ''},
        ${finalDailyId},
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
      id: result[0]?.id,
      voucherId: finalVoucherId,
      dailyPurchaseId: finalDailyId
    });
  } catch (error) {
    console.error('Save Purchase Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    const parsedId = parseInt(id, 10);

    if (!id || isNaN(parsedId) || parsedId <= 0) {
      return NextResponse.json({ success: false, error: 'Valid entry ID is required' }, { status: 400 });
    }

    const sql = getDb();
    if (!sql) {
      return NextResponse.json({ success: false, error: 'Database not configured' }, { status: 500 });
    }

    await initDb();
    await sql`DELETE FROM purchases WHERE id = ${parsedId}`;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete Purchase Error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
