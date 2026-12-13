// Brewery feedback on Don't Crack from /dont-crack. Emails the answers to
// FEEDBACK_EMAIL (defaults to aperry@crackem.beer). If the owner left an email
// address, reply-to is set to it.
const { normalizeEmail, sendEmail, readBody } = require("./_lib");

const HOST = { yes: "I'd host it", maybe: "Maybe", no: "Not for us" };
const NIGHTS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Sunday"];
const TRIVIA = ["Yes, weekly", "Sometimes", "No"];

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/\r/g, "").trim().slice(0, max);
}

function oneLine(value) {
  return value.replace(/\s+/g, " ").trim();
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = readBody(req);

  // Honeypot: people never see this field, bots fill it in. Pretend it worked.
  if (body.website) return res.status(200).json({ ok: true });

  const name = oneLine(clean(body.name, 100));
  const brewery = oneLine(clean(body.brewery, 150));
  const city = oneLine(clean(body.city, 100));
  const contact = oneLine(clean(body.contact, 150));
  const comments = clean(body.comments, 5000);

  if (!name || !brewery) {
    return res.status(400).json({ error: "Please add your name and your brewery's name." });
  }

  const host = HOST[body.host];
  if (!host) return res.status(400).json({ error: "Let us know if you'd host a night." });

  const slowNights = Array.isArray(body.slowNights) ? NIGHTS.filter((n) => body.slowNights.includes(n)) : [];
  const trivia = TRIVIA.includes(body.trivia) ? body.trivia : "";

  const replyTo = normalizeEmail(contact) || undefined;
  const to = process.env.FEEDBACK_EMAIL || "aperry@crackem.beer";

  try {
    await sendEmail({
      to,
      replyTo,
      subject: `Don't Crack feedback from ${brewery}${city ? ` (${city})` : ""}: ${host}`,
      text: [
        `Name: ${name}`,
        `Brewery: ${brewery}`,
        `City: ${city || "-"}`,
        `Contact: ${contact || "-"}`,
        "",
        `Would host a night: ${host}`,
        `Slowest nights: ${slowNights.length ? slowNights.join(", ") : "-"}`,
        `Runs trivia now: ${trivia || "-"}`,
        "",
        "Comments:",
        comments || "-",
        "",
        `Sent ${new Date().toISOString()} from crackem.us/dont-crack`,
      ].join("\n"),
    });
  } catch (err) {
    console.error("dont-crack-feedback: could not send email", err);
    return res.status(500).json({ error: "We couldn't send your feedback. Please try again, or email aperry@crackem.beer." });
  }

  return res.status(200).json({ ok: true });
};
