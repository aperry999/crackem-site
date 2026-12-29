// Early access signups from /breweries. Adds the brewery to the MailerLite group
// "Brewery early access". If MailerLite isn't set up or the call fails, the signup
// is emailed to FEEDBACK_EMAIL instead, so it isn't lost.
const { normalizeEmail, sendEmail, readBody } = require("./_lib");

const GROUP_ID = "208230129635165897"; // MailerLite group "Brewery early access"
const NIGHTS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

async function addToMailerLite({ email, name, brewery, city, slowNight }) {
  const key = process.env.MAILERLITE_API_KEY;
  if (!key) throw new Error("MAILERLITE_API_KEY is not set");
  const fields = { name, company: brewery, city, signup_source: "breweries-page" };
  if (slowNight) fields.slow_night = slowNight;
  const r = await fetch("https://connect.mailerlite.com/api/subscribers", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email, fields, groups: [GROUP_ID] }),
    signal: AbortSignal.timeout(6000),
  });
  if (!r.ok) throw new Error(`MailerLite error ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = readBody(req);

  // Honeypot: people never see this field, bots fill it in. Pretend it worked.
  if (body.website) return res.status(200).json({ ok: true });

  const signup = {
    brewery: clean(body.brewery, 150),
    city: clean(body.city, 100),
    name: clean(body.name, 100),
    email: normalizeEmail(body.email),
    slowNight: NIGHTS.includes(body.slow_night) ? body.slow_night : "",
  };

  if (!signup.brewery || !signup.city || !signup.name) {
    return res.status(400).json({ error: "Please add your brewery, your city and your name." });
  }
  if (!signup.email) {
    return res.status(400).json({ error: "That email doesn't look right. Please check it." });
  }

  try {
    await addToMailerLite(signup);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("brewery-early-access: MailerLite failed, sending by email instead", err);
  }

  try {
    await sendEmail({
      to: process.env.FEEDBACK_EMAIL || "aperry@crackem.beer",
      replyTo: signup.email,
      subject: `Early access signup from ${signup.brewery} (not in MailerLite)`,
      text: [
        "This signup couldn't be added to MailerLite. Add it to the \"Brewery early access\" group by hand.",
        "",
        `Brewery: ${signup.brewery}`,
        `City: ${signup.city}`,
        `Name: ${signup.name}`,
        `Email: ${signup.email}`,
        `Slowest night: ${signup.slowNight || "-"}`,
      ].join("\n"),
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("brewery-early-access: could not send email", err);
    return res.status(500).json({ error: "We couldn't add you to the list. Please try again, or email aperry@crackem.beer." });
  }
};
