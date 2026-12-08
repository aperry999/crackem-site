// Brewery feature feedback from /preview. Emails the answers to FEEDBACK_EMAIL
// (defaults to aperry@crackem.beer). If the owner left an email address, reply-to
// is set to it so you can answer them straight from your inbox.
const { normalizeEmail, sendEmail, readBody } = require("./_lib");

const FEATURES = ["Return visit rewards", "Last Call", "Anytime trivia", "Kids mode", "Event promotion"];
const ANSWERS = ["I'd use this", "Maybe", "Not for us", "No answer"];

function clean(value, max) {
  if (typeof value !== "string") return "";
  return value.replace(/\r/g, "").trim().slice(0, max);
}

// Subject lines can't contain line breaks.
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

  // Only accept the features and answers the page offers.
  const raw = body.reactions && typeof body.reactions === "object" ? body.reactions : {};
  const reactions = FEATURES.map((f) => [f, ANSWERS.includes(raw[f]) ? raw[f] : "No answer"]);
  const answered = reactions.filter(([, v]) => v !== "No answer").length;

  if (answered === 0 && !comments) {
    return res.status(400).json({ error: "Tap a reaction on at least one feature, or leave a comment." });
  }

  const replyTo = normalizeEmail(contact) || undefined;
  const to = process.env.FEEDBACK_EMAIL || "aperry@crackem.beer";

  try {
    await sendEmail({
      to,
      replyTo,
      subject: `Feature feedback from ${brewery}${city ? ` (${city})` : ""}`,
      text: [
        `Name: ${name}`,
        `Brewery: ${brewery}`,
        `City: ${city || "-"}`,
        `Contact: ${contact || "-"}`,
        "",
        ...reactions.map(([f, v]) => `${f}: ${v}`),
        "",
        "Comments:",
        comments || "-",
        "",
        `Sent ${new Date().toISOString()} from crackem.us/preview`,
      ].join("\n"),
    });
  } catch (err) {
    console.error("brewery-feedback: could not send email", err);
    return res.status(500).json({ error: "We couldn't send your feedback. Please try again, or email aperry@crackem.beer." });
  }

  return res.status(200).json({ ok: true });
};
