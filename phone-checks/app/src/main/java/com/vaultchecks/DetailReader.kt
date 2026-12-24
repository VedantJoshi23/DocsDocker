package com.vaultchecks

import java.time.DateTimeException
import java.time.LocalDate

/** What was found in a document's text. Always a suggestion: the person has to confirm it. */
data class Details(val kind: Kind?, val number: String?, val expiry: LocalDate?, val note: String? = null)

enum class Kind(val label: String) {
    PASSPORT("Passport"),
    LICENCE("Driving licence"),
    PUC("PUC certificate"),
    MOTOR_INSURANCE("Motor insurance"),
    RC("Vehicle RC"),
    AADHAAR("Aadhaar card"),
    PAN("PAN card"),
}

/** Finds a document's kind, number and expiry date in plain text. No Android code, so it is easy to test. */
object DetailReader {
    // Most telling words first: an insurance policy also mentions the vehicle's registration.
    private val KINDS = listOf(
        Kind.PASSPORT to Regex("""P<IND|REPUBLIC OF INDIA[\s\S]*PASSPORT|PASSPORT NO"""),
        Kind.MOTOR_INSURANCE to Regex("""INSURANCE|POLICY (NO|NUMBER)"""),
        Kind.PUC to Regex("""POLLUTION UNDER CONTROL|\bPUCC?\b"""),
        Kind.LICENCE to Regex("""DRIVING LICEN[CS]E"""),
        Kind.RC to Regex("""CERTIFICATE OF REGISTRATION|REGISTRATION CERTIFICATE"""),
        Kind.PAN to Regex("""PERMANENT ACCOUNT NUMBER"""),
        Kind.AADHAAR to Regex("""AADHAAR|UNIQUE IDENTIFICATION AUTHORITY"""),
    )

    private val NUMBERS = mapOf(
        Kind.PASSPORT to Regex("""\b[A-Z][0-9]{7}\b"""),
        Kind.LICENCE to Regex("""\b[A-Z]{2}[- ]?[0-9O]{2}[- ]?(?:19|2[0O])[0-9O]{2}[- ]?[0-9O]{7}\b"""),
        Kind.PUC to Regex("""\b[A-Z]{2}[0-9O]{8,}\b"""),
        Kind.MOTOR_INSURANCE to Regex("""(?<=POLICY (?:NO|NUMBER)[ .:]{0,4})[A-Z0-9][A-Z0-9/-]{6,}"""),
        Kind.RC to Regex("""\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[A-Z]{1,3}[ -]?[0-9]{4}\b"""),
        Kind.PAN to Regex("""\b[A-Z]{5}[0-9]{4}[A-Z]\b"""),
    )
    private val AADHAAR_NUMBER = Regex("""\b[0-9X*]{4} ?[0-9X*]{4} ?([0-9]{4})\b""")

    private val EXPIRY_LABEL = Regex(
        """VALID(?:ITY)?\s*(?:\([A-Z]+\))?\s*(?:TILL|UP ?TO|UNTIL|TO)?\b|EXPIR(?:Y|ES)|\bTO MIDNIGHT OF\b""",
    )
    private val START_LABEL = Regex("""VALID FROM|DATE OF ISSUE|ISSUED? (?:ON|DATE)|BIRTH|\bDOB\b""")
    private const val MONTHS = "JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC"
    private val DATE = Regex("""\b(\d{1,2})\s?[/.\- ]\s?(\d{1,2}|(?:$MONTHS)[A-Z]*)\s?[/.\- ,]\s?(\d{4})\b""")
    private val NEVER_EXPIRES = setOf(Kind.PAN, Kind.AADHAAR)

    fun read(raw: String): Details {
        val text = raw.uppercase().replace('–', '-').replace('—', '-')
        passportCode(text)?.let { return it }
        val kind = KINDS.firstOrNull { it.second.containsMatchIn(text) }?.first
        if (kind in NEVER_EXPIRES) return Details(kind, number(kind, text), null, "This kind of document does not expire.")
        val expiry = expiry(text)
        return Details(kind, number(kind, text), expiry, if (expiry == null) "No expiry date found. Please type it in." else null)
    }

    private fun number(kind: Kind?, text: String): String? = when (kind) {
        null -> null
        // The full Aadhaar number is never kept.
        Kind.AADHAAR -> AADHAAR_NUMBER.find(text)?.let { "XXXX XXXX ${it.groupValues[1]}" }
        // Pictures often give the letter O for a zero. After the two state letters these hold digits only.
        Kind.LICENCE, Kind.PUC -> NUMBERS[kind]?.find(text)?.value?.let { it.take(2) + it.drop(2).replace('O', '0') }
        else -> NUMBERS[kind]?.find(text)?.value?.trim()
    }

    /** Only a date with an expiry label counts. If several do and they disagree, none is offered. */
    private fun expiry(text: String): LocalDate? {
        val lines = text.lines().map { it.trim() }.filter { it.isNotEmpty() }
        val found = mutableSetOf<LocalDate>()
        lines.forEachIndexed { i, line ->
            val label = EXPIRY_LABEL.find(line) ?: return@forEachIndexed
            if (START_LABEL.containsMatchIn(line.substring(label.range.first))) return@forEachIndexed
            val here = dates(line.substring(label.range.last + 1))
            // In pictures the date is often read as the line below its label.
            val next = lines.getOrNull(i + 1)?.takeIf { here.isEmpty() && !it.any { c -> c in 'A'..'Z' } || here.isEmpty() && DATE.matches(it) }
            val all = here.ifEmpty { next?.let(::dates).orEmpty() }
            // "Valid 12/03/2026 to 11/03/2027": the last one is the end.
            all.maxOrNull()?.let(found::add)
        }
        return found.singleOrNull()
    }

    private fun dates(s: String): List<LocalDate> = DATE.findAll(s).mapNotNull { m ->
        val (d, mo, y) = m.destructured
        val month = mo.toIntOrNull() ?: (MONTHS.split("|").indexOf(mo.take(3)) + 1)
        date(y.toInt(), month, d.toInt())
    }.toList()

    private fun date(y: Int, m: Int, d: Int): LocalDate? = try { LocalDate.of(y, m, d) } catch (_: DateTimeException) { null }

    /** The two coded lines at the foot of a passport carry check digits, so a misread is caught. */
    private fun passportCode(text: String): Details? {
        val line = text.lines().map { it.replace(" ", "").replace('«', '<') }
            .firstOrNull { it.length == 44 && !it.startsWith("P<") && it.substring(10, 13).all { c -> c in 'A'..'Z' || c == '<' } } ?: return null
        val number = line.substring(0, 9)
        val expiry = line.substring(21, 27)
        if (check(number) != line[9] || check(expiry) != line[27]) {
            return Details(Kind.PASSPORT, null, null, "The coded lines were misread. Please take the picture again.")
        }
        val e = date(2000 + expiry.take(2).toInt(), expiry.substring(2, 4).toInt(), expiry.takeLast(2).toInt())
        return Details(Kind.PASSPORT, number.trimEnd('<'), e)
    }

    private fun check(s: String): Char {
        val weights = intArrayOf(7, 3, 1)
        val sum = s.mapIndexed { i, c ->
            val v = when (c) { in '0'..'9' -> c - '0'; in 'A'..'Z' -> c - 'A' + 10; else -> 0 }
            v * weights[i % 3]
        }.sum()
        return '0' + sum % 10
    }
}
