const { createClient } = require("@supabase/supabase-js");

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");

  const action = req.query.action;
  const userID = req.query.userID;
  const ref = req.query.ref;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  // ✅ Missing action
  if (!action) {
    return res.status(400).json({ error: "Missing action" });
  }

  // ✅ مستخدم جديد؟ سجّله
  if (action === "registerUser") {
    if (!userID) return res.status(400).json({ error: "Missing userID" });

    await supabase
      .from("players")
      .upsert({ user_id: userID });

    return res.json({ success: true, message: "User registered ✅" });
  }

  // ✅ تسجيل إحالة ref_12345
  if (action === "ref") {
    if (!userID || !ref)
      return res.status(400).json({ error: "Missing userID or ref" });

    if (`${userID}` === `${ref}`)
      return res.json({ success: false, message: "Cannot self-refer" });

    // تحقق إن كانت الإحالة مسجلة مسبقًا
    const { data: exists } = await supabase
      .from("players")
      .select("referrer")
      .eq("user_id", userID)
      .single();

    if (exists && exists.referrer) {
      return res.json({
        success: false,
        message: "Referral already counted"
      });
    }

    // ✅ سجل الإحالة
    await supabase
      .from("players")
      .upsert({
        user_id: userID,
        referrer: ref
      });

    return res.json({ success: true, message: "Referral saved ✅" });
  }

  // ✅ جلب عدد الإحالات
  if (action === "getRefCount") {
    if (!userID) return res.status(400).json({ error: "Missing userID" });

    const { count } = await supabase
      .from("players")
      .select("*", { count: "exact", head: true })
      .eq("referrer", userID);

    return res.json({ success: true, count: count || 0 });
  }

  // ✅ اكشنات غير صحيحة
  return res.status(400).json({ error: "Invalid action" });
};
