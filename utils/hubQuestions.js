/* ------------------------------------------------------------------
 * hubQuestions — turns a Feedback Hub question into what the app shows.
 *
 * The hub's six answer types: short text, long text, single choice,
 * multiple choice, rating, yes no. answerType is normalised by dropping
 * everything but letters ("yes no" / "yes_no" / "YesNo" all work).
 * Anything else — or a choice question without options — → null:
 * skipped, never a broken card. Answer formats sent to the hub:
 *   rating → number 1..max     yesno → boolean     text / longtext → string
 *   single → the option's value                    multi → array of values
 * ------------------------------------------------------------------ */

const KINDS = {
    rating: "rating",
    stars: "rating",
    yesno: "yesno",
    boolean: "yesno",
    shorttext: "text",
    text: "text",
    longtext: "longtext",
    paragraph: "longtext",
    singlechoice: "single",
    choice: "single",
    multiplechoice: "multi",
    multichoice: "multi",
};

export const TEXT_LIMIT = 500; // short text; long text and messages get twice this

export function kindOf(question) {
    const key = String(question?.answerType ?? "").toLowerCase().replace(/[^a-z]/g, "");
    const kind = KINDS[key] ?? null;
    if ((kind === "single" || kind === "multi") && !optionsOf(question).length) return null;
    return kind;
}

// Choice options as [{ value, label }], whether the hub sends ["A", "B"],
// [{ value/id, label/text }], or wraps them in { choices } / { options }
export function optionsOf(question) {
    const raw = question?.options;
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.choices) ? raw.choices : Array.isArray(raw?.options) ? raw.options : [];
    return list
        .map((o) => {
            if (typeof o === "string" || typeof o === "number") return { value: o, label: String(o) };
            const value = o?.value ?? o?.id ?? o?.label ?? o?.text;
            const label = o?.label ?? o?.text ?? o?.value;
            return value == null || label == null ? null : { value, label: String(label) };
        })
        .filter(Boolean);
}

// Stars to show for a rating (the hub may send { max } in options; 5 otherwise)
export function ratingMax(question) {
    const max = Number(question?.options?.max);
    return max >= 3 && max <= 10 ? max : 5;
}

// The readable version kept in the local inbox ("★★★★☆", "Yes", "Rain, Snow", the text)
export function shownAnswer(question, answer) {
    const kind = kindOf(question);
    if (kind === "rating") return "★".repeat(answer) + "☆".repeat(ratingMax(question) - answer);
    if (kind === "yesno") return answer ? "Yes" : "No";
    if (kind === "single" || kind === "multi") {
        const labels = Object.fromEntries(optionsOf(question).map((o) => [o.value, o.label]));
        return [].concat(answer).map((v) => labels[v] ?? String(v)).join(", ");
    }
    return String(answer);
}

// Questions still waiting for an answer, in the hub's order
export function openQuestions(hub) {
    return (hub?.questions ?? []).filter((q) => kindOf(q) && !hub.answered?.[q.id]);
}
