/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";

// Import ข้อมูลสินค้า
import productsData from "@/data/products.json";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { text } = body;

    // 1. เช็คไฟล์สินค้า
    if (!productsData || !Array.isArray(productsData)) {
      console.error("❌ หาไฟล์ products.json ไม่เจอ หรือ Format ผิด");
      return NextResponse.json(
        { error: "Product file not found!" },
        { status: 500 },
      );
    }

    console.log(`✅ อ่านเจอสินค้า ${productsData.length} รายการ`);

    // 2. ดึง URL จาก .env.local
    const n8nUrl = process.env.N8N_WEBHOOK_URL;

    // เช็คว่ามี URL หรือไม่ (กันลืมใส่ใน .env)
    if (!n8nUrl) {
      console.error("❌ ไม่พบ N8N_WEBHOOK_URL ในไฟล์ .env.local");
      return NextResponse.json(
        { error: "Server Configuration Error: Missing Webhook URL" },
        { status: 500 },
      );
    }

    // 3. ส่งข้อมูลไป n8n
    const n8nResponse = await fetch(n8nUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text,
        products: productsData, // ส่งสินค้าไปให้ n8n
      }),
    });

    if (!n8nResponse.ok) {
      const errorText = await n8nResponse.text();
      // เช็คว่าเป็น 404 หรือไม่ (URL ผิด)
      if (n8nResponse.status === 404) {
        throw new Error(
          `หา Webhook ไม่เจอ (404) - กรุณาเช็ค URL ใน .env.local หรือกด Execute Node ใน n8n`,
        );
      }
      console.error("❌ n8n Error:", errorText);
      throw new Error(`n8n ตอบกลับมาว่า: ${n8nResponse.statusText}`);
    }

    const raw = await n8nResponse.json();

    // Debug: ดูว่า n8n ส่งอะไรกลับมา
    console.log("📦 n8n raw response:", JSON.stringify(raw).slice(0, 500));

    // n8n อาจตอบกลับมาหลาย format:
    // 1. { transcript, answer }           → ใช้ได้เลย
    // 2. [{ transcript, answer }]         → Array ต้องดึง [0]
    // 3. [{ json: { transcript, answer }}] → Nested ต้องดึง [0].json
    // 4. { json: { transcript, answer }}  → ต้องดึง .json
    let result;
    if (Array.isArray(raw)) {
      const first = raw[0];
      result = first?.json || first || {};
    } else if (raw?.json) {
      result = raw.json;
    } else {
      result = raw;
    }

    console.log("✅ Parsed result:", JSON.stringify(result).slice(0, 300));
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("🔥 API Error:", error.message);
    return NextResponse.json(
      { error: error.message || "Internal Server Error!" },
      { status: 500 },
    );
  }
}
