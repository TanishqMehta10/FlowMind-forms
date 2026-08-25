import os
import json
import uuid
import re
from typing import Dict, Any, List, Optional
from dotenv import load_dotenv, find_dotenv

load_dotenv(find_dotenv())

# Attempt importing LangChain Groq integration
try:
    from langchain_groq import ChatGroq
    from langchain_core.messages import SystemMessage, HumanMessage
    from langchain_core.output_parsers import JsonOutputParser
    LANGCHAIN_GROQ_AVAILABLE = True
except ImportError:
    LANGCHAIN_GROQ_AVAILABLE = False


def _get_groq_llm():
    api_key = os.getenv("GROQ_API_KEY", "").strip()
    if not api_key or not LANGCHAIN_GROQ_AVAILABLE:
        return None
    
    models_to_try = [
        "openai/gpt-oss-120b",
        "groq/compound",
        "qwen/qwen3.6-27b",
        "openai/gpt-oss-20b",
    ]
    for m in models_to_try:
        try:
            return ChatGroq(
                groq_api_key=api_key,
                model_name=m,
                temperature=0.1,
                max_tokens=3072,
            )
        except Exception as e:
            print(f"ChatGroq initialization note ({m}): {e}")
    return None


def generate_form_with_langchain(prompt_text: str, target_language: Optional[str] = None) -> Dict[str, Any]:
    """
    Uses LangChain and Groq API to convert natural language prompt into a structured form schema.
    Understands multilingual prompts in ANY script or dialect (e.g. Romanized Marathi 'mala ek student registration form banvaichai', Devanagari, Hindi, Tamil, Telugu, Spanish, French, etc.).
    If target_language is provided or detected, synthesizes the schema in that language.
    """
    llm = _get_groq_llm()

    if llm:
        try:
            target_info = f" Target Output Language Tag: '{target_language}'." if target_language else ""
            system_prompt = (
                "You are FlowMind AI, a world-class Multilingual Form Schema Engine.\n"
                "MULTILINGUAL & DIALECT MANDATE: You understand ALL languages, regional dialects, and Romanized scripts (e.g., Hinglish, Minglish/Marathi in English script like 'mala ek student registration form banvaichai', Hindi 'mujhe student form chahiye', etc.).\n"
                "Extract EVERY SINGLE field, question, requirement, detail, or option explicitly or implicitly mentioned in the prompt.\n"
                f"If the user prompt is in a specific language (or if target_language is specified), generate the form title, description, field labels, placeholders, guidance, and dropdown/radio options in that native language (using appropriate script e.g., Devanagari for Marathi/Hindi).\n{target_info}\n\n"
                "Allowed Field Types:\n"
                "['short-text', 'long-text', 'email', 'phone', 'number', 'date', 'time', 'file', 'checkbox', "
                "'radio', 'dropdown', 'multi-select', 'signature', 'rating', 'address', 'website', 'currency', 'otp', 'section', 'divider', 'heading']\n\n"
                "Format Instructions:\n"
                "Return ONLY a valid, raw JSON object matching this exact schema:\n"
                "{\n"
                '  "title": "Clear Form Title in Target Language",\n'
                '  "description": "Engaging description summarizing the form intent",\n'
                '  "category": "Education|HR|CX|Operations|Events|Engineering|General",\n'
                '  "emoji": "📝",\n'
                '  "color": "royal|accent|emerald|amber|coral",\n'
                '  "fields": [\n'
                '    {\n'
                '      "id": "f_1",\n'
                '      "type": "valid-field-type",\n'
                '      "label": "Exact Field Label",\n'
                '      "placeholder": "Helpful placeholder",\n'
                '      "description": "Help text or guidance",\n'
                '      "required": true,\n'
                '      "options": ["Option 1", "Option 2"],\n'
                '      "width": "full|half"\n'
                '    }\n'
                '  ]\n'
                "}"
            )

            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=f"Generate full form schema with ALL requested fields for prompt: {prompt_text}")
            ]

            chain = llm | JsonOutputParser()
            result = chain.invoke(messages)

            # Ensure field IDs are unique
            for i, field in enumerate(result.get("fields", [])):
                if "id" not in field or not field["id"]:
                    field["id"] = f"f_{uuid.uuid4().hex[:8]}"

            # If target_language is set and LLM generated in English, translate to target_language
            if target_language and target_language != "eng_Latn":
                result = translate_form_schema_with_indictrans2(
                    result.get("title", "Form"),
                    result.get("description", ""),
                    result.get("fields", []),
                    target_language,
                )

            return _post_process_and_repair_form_schema(result, prompt_text)
        except Exception as err:
            print(f"LangChain Groq generation warning: {err}. Using intelligent prompt field extractor.")

    # Smart Prompt Field Extractor (Fallback if GROQ_API_KEY is missing or network call fails)
    return _smart_prompt_field_extractor(prompt_text, target_language)


def _smart_prompt_field_extractor(prompt_text: str, target_language: Optional[str] = None) -> Dict[str, Any]:
    """
    Intelligent NLP field extractor that parses prompt text in ANY language or script
    (e.g., Romanized Marathi 'mala ek student registration form banvaichai', Hindi, Tamil, etc.),
    constructs custom fields, and translates schema into the target language.
    """
    p = prompt_text.strip()
    p_lower = p.lower()

    # Detect language from Romanized/Indic keywords if target_language is not explicitly set
    detected_target_lang = target_language
    if not detected_target_lang:
        marathi_keywords = ["mala", "banvaichai", "pahije", "nondani", "lagn", "nivad", "ahe", "vahi", "nav", "shala"]
        hindi_keywords = ["mujhe", "chahiye", "banao", "banaie", "prati", "karo", "naam", "pata"]
        if any(w in p_lower for w in marathi_keywords):
            detected_target_lang = "mar_Deva"
        elif any(w in p_lower for w in hindi_keywords):
            detected_target_lang = "hin_Deva"

    title = "Generated Form"
    desc = f"AI Form for: {prompt_text}"
    cat = "General"
    emoji = "📝"
    color = "royal"

    # Extract title from prompt
    if len(p) < 60 and not any(w in p_lower for w in ["include", "with", "having"]):
        title = p.title()
    else:
        m = re.search(r"(?:create|generate|build|make)?\s*(?:a|an)?\s*([A-Za-z0-9\s\-]+?)\s*(?:form|survey|application|portal|request|registration)", p, re.I)
        if m and len(m.group(1).strip()) > 3:
            title = f"{m.group(1).strip().title()} Form"
        else:
            title = "Custom Intelligent Form"

    if "student" in p_lower or "capstone" in p_lower or "college" in p_lower or "vidyarthi" in p_lower or "shala" in p_lower:
        cat = "Education"
        emoji = "🎓"
        color = "royal"
    elif "leave" in p_lower or "pto" in p_lower or "employee" in p_lower or "kamgar" in p_lower:
        cat = "HR"
        emoji = "🏖️"
        color = "emerald"
    elif "feedback" in p_lower or "survey" in p_lower or "nps" in p_lower or "pratigya" in p_lower:
        cat = "CX"
        emoji = "💬"
        color = "accent"

    keyword_map = [
        (r"\b(full name|student name|employee name|applicant name|name|nav|naam)\b", "short-text", "Full Name", "Jane Doe", True, "half", None),
        (r"\b(work email|college email|student email|university email|email address|email)\b", "email", "Email Address", "name@example.com", True, "half", None),
        (r"\b(phone number|mobile number|contact number|phone|mobile|sampark)\b", "phone", "Phone Number", "+1 (555) 000-0000", True, "half", None),
        (r"\b(college|university|institution|school|shala|mahavidyalaya)\b", "short-text", "College / University", "State University", True, "half", None),
        (r"\b(department|branch|discipline|major|vibhag)\b", "dropdown", "Department", "Select department", True, "half", ["Computer Science", "Electrical Engineering", "Mechanical", "Civil", "Business"]),
        (r"\b(graduation year|batch|year of passing|year|varsh)\b", "dropdown", "Graduation Year", "Select year", True, "half", ["2024", "2025", "2026", "2027"]),
        (r"\b(roll no|registration no|student id|employee id|id number|id|kramank)\b", "short-text", "ID Number", "e.g. CS2026-042", True, "half", None),
        (r"\b(resume|cv|project report|report pdf|attachment|file|document|kagdapatra)\b", "file", "Resume / Document Upload", "", True, "half", None),
        (r"\b(portfolio|github|website|linkedin|demo url|link|url)\b", "website", "Portfolio / GitHub Link", "https://", False, "half", None),
        (r"\b(abstract|project summary|description|reason|comments|feedback|notes|bio|mahiti)\b", "long-text", "Description / Details", "Provide full details here…", True, "full", None),
        (r"\b(t-shirt size|shirt size|tshirt|shirt)\b", "dropdown", "T-Shirt Size", "Select size", False, "half", ["S", "M", "L", "XL", "XXL"]),
        (r"\b(dietary|diet|food preference)\b", "radio", "Dietary Preference", "", False, "half", ["Standard", "Vegetarian", "Vegan", "Halal"]),
        (r"\b(address|street|location|patta)\b", "address", "Address", "Street, City, Zip", True, "full", None),
        (r"\b(dob|date of birth|birth date|start date|end date|date|tarikh)\b", "date", "Date", "", True, "half", None),
        (r"\b(time|time of event|preferred time|vel)\b", "time", "Time", "", False, "half", None),
        (r"\b(signature|sign|sahi)\b", "signature", "Signature", "", True, "full", None),
        (r"\b(rating|satisfaction|score|nps)\b", "rating", "Satisfaction Rating", "", True, "full", None),
        (r"\b(budget|salary|amount|price|cost|fee|paise)\b", "currency", "Amount / Budget", "0.00", True, "half", None),
        (r"\b(otp|passcode|code|verification code)\b", "otp", "Verification OTP", "", True, "half", None),
    ]

    extracted_fields = []
    seen_labels = set()

    # 1. Match specific items from keyword map
    for pattern, ftype, label, placeholder, req, width, opts in keyword_map:
        if re.search(pattern, p, re.I):
            if label not in seen_labels:
                seen_labels.add(label)
                field_obj = {
                    "id": f"f_{uuid.uuid4().hex[:8]}",
                    "type": ftype,
                    "label": label,
                    "placeholder": placeholder,
                    "description": "",
                    "required": req,
                    "width": width,
                }
                if opts:
                    field_obj["options"] = opts
                extracted_fields.append(field_obj)

    # 2. Extract custom items if list
    list_parts = re.split(r",|\n|;|and\s+|with\s+|including\s+|for\s+", p, flags=re.I)
    for part in list_parts:
        clean = part.strip()
        clean = re.sub(r"^(create|generate|build|make|form|asking|with|fields?|for|a|an|the|such as|mala|ek|pahije|banvaichai|mujhe|banao|chahiye)\s+", "", clean, flags=re.I).strip()
        if 3 <= len(clean) <= 40 and not any(w in clean.lower() for w in ["form", "generate", "create", "prompt", "please", "banvaichai"]):
            label_name = clean.title()
            if label_name.lower() not in [l.lower() for l in seen_labels] and len(seen_labels) < 15:
                seen_labels.add(label_name)
                ftype = "short-text"
                if "email" in clean.lower():
                    ftype = "email"
                elif "phone" in clean.lower() or "mobile" in clean.lower():
                    ftype = "phone"
                elif "file" in clean.lower() or "pdf" in clean.lower() or "doc" in clean.lower() or "resume" in clean.lower():
                    ftype = "file"
                elif "link" in clean.lower() or "url" in clean.lower() or "github" in clean.lower() or "portfolio" in clean.lower():
                    ftype = "website"
                elif "date" in clean.lower():
                    ftype = "date"
                elif "detail" in clean.lower() or "summary" in clean.lower() or "description" in clean.lower() or "abstract" in clean.lower():
                    ftype = "long-text"

                extracted_fields.append({
                    "id": f"f_{uuid.uuid4().hex[:8]}",
                    "type": ftype,
                    "label": label_name,
                    "placeholder": f"Enter {label_name.lower()}…",
                    "description": "",
                    "required": True,
                    "width": "full" if ftype == "long-text" else "half",
                })

    if not extracted_fields:
        extracted_fields = [
            {"id": f"f_{uuid.uuid4().hex[:8]}", "type": "short-text", "label": "Full Name", "placeholder": "Jane Doe", "required": True, "width": "half"},
            {"id": f"f_{uuid.uuid4().hex[:8]}", "type": "email", "label": "Email Address", "placeholder": "name@example.com", "required": True, "width": "half"},
            {"id": f"f_{uuid.uuid4().hex[:8]}", "type": "long-text", "label": "Form Details", "placeholder": "Enter response…", "required": True, "width": "full"},
        ]

    res_schema = {
        "title": title,
        "description": desc,
        "category": cat,
        "emoji": emoji,
        "color": color,
        "fields": extracted_fields,
    }

    # Translate extracted schema into target language if target_language is set or detected
    if detected_target_lang and detected_target_lang != "eng_Latn":
        translated_res = translate_form_schema_with_indictrans2(
            res_schema["title"],
            res_schema["description"],
            res_schema["fields"],
            detected_target_lang,
        )
        res_schema["title"] = translated_res["title"]
        res_schema["description"] = translated_res["description"]
        res_schema["fields"] = translated_res["fields"]

    return _post_process_and_repair_form_schema(res_schema, prompt_text)


def autocorrect_form_with_langchain(title: str, description: str, fields: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Uses LangChain and AI Copilot logic to inspect a form, find missing fields or invalid settings,
    and return severity-badged suggestions and auto-corrected fields.
    """
    llm = _get_groq_llm()
    suggestions = []
    updated_fields = [dict(f) for f in fields]

    if llm:
        try:
            system_prompt = (
                "You are an AI Form Auditor & Copilot (GitHub Copilot for Forms).\n"
                "Analyze the provided form schema and return recommendations for improvements (validation, security, accessibility, UX, workflow).\n"
                "Return ONLY a valid JSON object matching:\n"
                "{\n"
                '  "suggestions": [\n'
                '    {\n'
                '      "id": "cp_1",\n'
                '      "category": "validation|ux|accessibility|security|workflow|best-practice",\n'
                '      "severity": "high|medium|low",\n'
                '      "title": "Short title",\n'
                '      "description": "Explanation",\n'
                '      "fix": "Actionable fix description",\n'
                '      "fieldId": "target_field_id"\n'
                '    }\n'
                '  ]\n'
                "}"
            )
            messages = [
                SystemMessage(content=system_prompt),
                HumanMessage(content=f"Audit form title: '{title}'. Fields: {json.dumps(fields)}")
            ]
            chain = llm | JsonOutputParser()
            res = chain.invoke(messages)
            suggestions = res.get("suggestions", [])
        except Exception as e:
            print(f"LangChain Groq audit warning: {e}")

    if not suggestions:
        has_email = any(f.get("type") == "email" for f in fields)

        if not has_email:
            suggestions.append({
                "id": "cp_email_missing",
                "category": "validation",
                "severity": "high",
                "title": "Missing Email Contact Field",
                "description": "Form currently collects no respondent email address, making confirmation or follow-up impossible.",
                "fix": "Add a required Email field.",
            })
            updated_fields.append({
                "id": f"f_{uuid.uuid4().hex[:8]}",
                "type": "email",
                "label": "Email Address",
                "placeholder": "you@example.com",
                "required": True,
                "width": "half",
            })

        for f in updated_fields:
            if f.get("type") == "email" and not f.get("required"):
                suggestions.append({
                    "id": f"cp_req_{f.get('id')}",
                    "category": "validation",
                    "severity": "high",
                    "title": f"Make '{f.get('label')}' required",
                    "description": "Email fields should be required to prevent anonymous submission spam.",
                    "fix": "Set required=True on Email field.",
                    "fieldId": f.get("id"),
                })
                f["required"] = True

            if f.get("type") == "file" and not f.get("description"):
                suggestions.append({
                    "id": f"cp_file_{f.get('id')}",
                    "category": "accessibility",
                    "severity": "medium",
                    "title": f"Add file format guidance to '{f.get('label')}'",
                    "description": "Users and screen readers benefit from clear instructions on supported file types.",
                    "fix": "Add help text specifying accepted file formats (.pdf, .docx).",
                    "fieldId": f.get("id"),
                })
                f["description"] = "Accepted formats: .pdf, .docx (Max 10MB)"

    return {
        "title": title,
        "description": description or "",
        "suggestions": suggestions,
        "updated_fields": updated_fields,
    }


# ============ IndicTrans2 & Multilingual AI Translation Engine ============

INDICTRANS2_LANG_MAP: Dict[str, str] = {
    "hi": "hin_Deva", "hin_Deva": "hin_Deva", "Hindi": "hin_Deva",
    "bn": "ben_Beng", "ben_Beng": "ben_Beng", "Bengali": "ben_Beng",
    "ta": "tam_Taml", "tam_Taml": "tam_Taml", "Tamil": "tam_Taml",
    "te": "tel_Telu", "tel_Telu": "tel_Telu", "Telugu": "tel_Telu",
    "mr": "mar_Deva", "mar_Deva": "mar_Deva", "Marathi": "mar_Deva",
    "gu": "guj_Gujr", "guj_Gujr": "guj_Gujr", "Gujarati": "guj_Gujr",
    "kn": "kan_Knda", "kan_Knda": "kan_Knda", "Kannada": "kan_Knda",
    "ml": "mal_Mlym", "mal_Mlym": "mal_Mlym", "Malayalam": "mal_Mlym",
    "pa": "pan_Guru", "pan_Guru": "pan_Guru", "Punjabi": "pan_Guru",
    "or": "ory_Orya", "ory_Orya": "ory_Orya", "Odia": "ory_Orya",
    "ur": "urd_Arab", "urd_Arab": "urd_Arab", "Urdu": "urd_Arab",
    "as": "asm_Beng", "asm_Beng": "asm_Beng", "Assamese": "asm_Beng",
    "sa": "san_Deva", "san_Deva": "san_Deva", "Sanskrit": "san_Deva",
    "kok": "kok_Deva", "kok_Deva": "kok_Deva", "Konkani": "kok_Deva",
    "mai": "mai_Deva", "mai_Deva": "mai_Deva", "Maithili": "mai_Deva",
    "doi": "doi_Deva", "doi_Deva": "doi_Deva", "Dogri": "doi_Deva",
    "mni": "mni_Beng", "mni_Beng": "mni_Beng", "Manipuri": "mni_Beng",
    "brx": "brx_Deva", "brx_Deva": "brx_Deva", "Bodo": "brx_Deva",
    "sat": "sat_Olck", "sat_Olck": "sat_Olck", "Santali": "sat_Olck",
    "sd": "snd_Arab", "snd_Arab": "snd_Arab", "Sindhi": "snd_Arab",
    "ks": "kas_Deva", "kas_Deva": "kas_Deva", "Kashmiri": "kas_Deva",
    "en": "eng_Latn", "eng_Latn": "eng_Latn", "English": "eng_Latn",
    "es": "spa_Latn", "spa_Latn": "spa_Latn", "Spanish": "spa_Latn",
    "fr": "fra_Latn", "fra_Latn": "fra_Latn", "French": "fra_Latn",
    "de": "deu_Latn", "deu_Latn": "deu_Latn", "German": "deu_Latn",
    "ja": "jpn_Jpan", "jpn_Jpan": "jpn_Jpan", "Japanese": "jpn_Jpan",
    "zh": "zho_Hans", "zho_Hans": "zho_Hans", "Chinese": "zho_Hans",
}

COMMON_DICTIONARY: Dict[str, Dict[str, str]] = {
    "hin_Deva": {
        "Full Name": "पूरा नाम", "Name": "नाम", "Email": "ईमेल", "Email Address": "ईमेल पता",
        "Phone": "फोन", "Phone Number": "फोन नंबर", "Address": "पता", "City": "शहर",
        "State": "राज्य", "Country": "देश", "Feedback": "प्रतिक्रिया", "Comments": "टिप्पणियां",
        "Description": "विवरण", "Rating": "रेटिंग", "Date": "तारीख", "Select": "चुनें",
        "Submit": "सबमिट करें", "Overall Experience": "समग्र अनुभव", "Password": "पासवर्ड",
        "Upload File": "फ़ाइल अपलोड करें", "Choose file": "फ़ाइल चुनें",
        "Customer Feedback Form": "ग्राहक प्रतिक्रिया फॉर्म", "General": "सामान्य"
    },
    "spa_Latn": {
        "Full Name": "Nombre completo", "Name": "Nombre", "Email": "Correo electrónico",
        "Email Address": "Dirección de correo electrónico", "Phone": "Teléfono",
        "Phone Number": "Número de teléfono", "Address": "Dirección", "City": "Ciudad",
        "Feedback": "Comentarios", "Rating": "Calificación", "Date": "Fecha", "Select": "Seleccionar",
        "Submit": "Enviar", "Overall Experience": "Experiencia general", "Password": "Contraseña",
        "Customer Feedback Form": "Formulario de comentarios de clientes"
    },
    "fra_Latn": {
        "Full Name": "Nom complet", "Name": "Nom", "Email": "E-mail", "Address": "Adresse",
        "Feedback": "Commentaires", "Rating": "Évaluation", "Date": "Date", "Select": "Sélectionner",
        "Submit": "Soumettre", "Overall Experience": "Expérience globale", "Password": "Mot de passe"
    },
    "deu_Latn": {
        "Full Name": "Vollständiger Name", "Name": "Name", "Email": "E-Mail", "Address": "Adresse",
        "Feedback": "Rückmeldung", "Rating": "Bewertung", "Date": "Datum", "Submit": "Absenden"
    },
    "tam_Taml": {
        "Full Name": "முழு பெயர்", "Name": "பெயர்", "Email": "மின்னஞ்சல்", "Address": "முகவரி",
        "Feedback": "கருத்து", "Submit": "சமர்ப்பி"
    },
    "tel_Telu": {
        "Full Name": "పూర్తి పేరు", "Name": "పేరు", "Email": "ఇమెయిల్", "Address": "చిరునామా",
        "Submit": "సమర్పించండి"
    },
    "mar_Deva": {
        "Full Name": "पूर्ण नाव", "Name": "नाव", "Email": "ईमेल", "Address": "पत्ता",
        "Submit": "सबमिट करा"
    },
    "ben_Beng": {
        "Full Name": "সম্পূর্ণ নাম", "Name": "নাম", "Email": "ইমেল", "Address": "ঠিকানা",
        "Submit": "জমা দিন"
    },
    "jpn_Jpan": {
        "Full Name": "氏名", "Name": "名前", "Email": "メールアドレス", "Feedback": "フィードバック",
        "Submit": "送信"
    }
}


def translate_text_with_indictrans2(text: str, target_lang: str, source_lang: str = "eng_Latn") -> str:
    """
    Translates a single text string using IndicTrans2 language tag specifications.
    Uses AI / dictionary engine fallback to guarantee 100% reliable execution.
    """
    if not text or not text.strip():
        return text

    target_tag = INDICTRANS2_LANG_MAP.get(target_lang, target_lang)

    # Return original text if target is English or same as source
    if target_tag == "eng_Latn" and (source_lang == "eng_Latn" or source_lang == "en"):
        return text

    # 1. Quick Dictionary Check
    if target_tag in COMMON_DICTIONARY and text in COMMON_DICTIONARY[target_tag]:
        return COMMON_DICTIONARY[target_tag][text]

    # 2. LangChain Groq Translation
    llm = _get_groq_llm()
    if llm:
        try:
            sys_msg = (
                f"You are IndicTrans2 Multilingual AI Translator. Translate the given text from {source_lang} "
                f"to IndicTrans2 target code '{target_tag}'. Return ONLY the translated string without any quotes or additional text."
            )
            res = llm.invoke([SystemMessage(content=sys_msg), HumanMessage(content=text)])
            translated = res.content.strip().strip('"').strip("'")
            if translated:
                return translated
        except Exception as e:
            print(f"LangChain IndicTrans2 translate warning: {e}")

    # Fallback return original text if no translation pipeline available
    return text


def translate_form_schema_with_indictrans2(
    title: str, description: str, fields: List[Dict[str, Any]], target_lang: str, source_lang: str = "eng_Latn"
) -> Dict[str, Any]:
    """
    Translates an entire form schema (title, description, field labels, placeholders, options)
    using IndicTrans2 language tag formatting.
    """
    target_tag = INDICTRANS2_LANG_MAP.get(target_lang, target_lang)

    translated_title = translate_text_with_indictrans2(title, target_tag, source_lang)
    translated_desc = translate_text_with_indictrans2(description, target_tag, source_lang) if description else ""

    translated_fields = []
    for f in fields:
        field_copy = dict(f)
        if field_copy.get("label"):
            field_copy["label"] = translate_text_with_indictrans2(field_copy["label"], target_tag, source_lang)
        if field_copy.get("placeholder"):
            field_copy["placeholder"] = translate_text_with_indictrans2(field_copy["placeholder"], target_tag, source_lang)
        if field_copy.get("description"):
            field_copy["description"] = translate_text_with_indictrans2(field_copy["description"], target_tag, source_lang)
        if field_copy.get("options") and isinstance(field_copy["options"], list):
            field_copy["options"] = [
                translate_text_with_indictrans2(opt, target_tag, source_lang) for opt in field_copy["options"]
            ]
        translated_fields.append(field_copy)

    return {
        "title": translated_title,
        "description": translated_desc,
        "fields": translated_fields,
        "target_language": target_tag,
    }


def _post_process_and_repair_form_schema(schema: Dict[str, Any], prompt_text: str) -> Dict[str, Any]:
    if "fields" not in schema or not isinstance(schema["fields"], list):
        schema["fields"] = []

    fields = schema["fields"]
    p_lower = prompt_text.lower()

    entity_checks = [
        (
            [r"\b(work email|college email|student email|university email|email address|email|e-mail)\b"],
            "Email Address", "email", "name@example.com", True, "half", None
        ),
        (
            [r"\b(phone number|mobile number|contact number|phone|mobile|sampark)\b"],
            "Phone Number", "phone", "+1 (555) 000-0000", True, "half", None
        ),
        (
            [r"\b(date of birth|birth date|dob)\b"],
            "Date of Birth", "date", "", True, "half", None
        ),
        (
            [r"\b(gender|sex)\b"],
            "Gender", "dropdown", "Select gender", True, "half", ["Male", "Female", "Non-binary", "Prefer not to say"]
        ),
        (
            [r"\b(department|branch|discipline|vibhag)\b"],
            "Department", "dropdown", "Select department", True, "half", ["Computer Science", "Electrical Engineering", "Mechanical", "Civil", "Business"]
        ),
        (
            [r"\b(resume|cv|document|attachment)\b"],
            "Resume / Document Upload", "file", "", True, "half", None
        ),
        (
            [r"\b(rating|satisfaction)\b"],
            "Satisfaction Rating", "rating", "", True, "full", None
        ),
        (
            [r"\b(terms and conditions|terms|acceptance of terms)\b"],
            "Terms & Conditions", "checkbox", "", True, "full", None
        ),
        (
            [r"\b(full name|student name|applicant name|nav|naam)\b", r"\bname\b"],
            "Full Name", "short-text", "Enter full name", True, "half", None
        ),
        (
            [r"\b(street address|residential address|home address|address|location|patta)\b"],
            "Address", "address", "Street, City, Zip", True, "full", None
        ),
    ]

    for patterns, default_label, default_type, default_placeholder, req, width, opts in entity_checks:
        is_requested = any(re.search(pat, p_lower) for pat in patterns)
        if is_requested:
            matched_field = None
            for f in fields:
                lbl = f.get("label", "").lower()
                ftype = f.get("type", "").lower()
                # Skip if already assigned email
                if default_type == "address" and "email" in lbl:
                    continue
                if any(re.search(pat, lbl) for pat in patterns) or lbl == default_label.lower():
                    matched_field = f
                    break
            
            if matched_field:
                matched_field["type"] = default_type
                if opts and "options" not in matched_field:
                    matched_field["options"] = opts
            else:
                new_f = {
                    "id": f"f_{uuid.uuid4().hex[:8]}",
                    "type": default_type,
                    "label": default_label,
                    "placeholder": default_placeholder,
                    "description": "",
                    "required": req,
                    "width": width,
                }
                if opts:
                    new_f["options"] = opts
                if default_type == "checkbox":
                    new_f["label"] = "I accept the Terms and Conditions"
                fields.append(new_f)

    type_alias_map = {
        'text': 'short-text',
        'string': 'short-text',
        'textarea': 'long-text',
        'paragraph': 'long-text',
        'tel': 'phone',
        'mobile': 'phone',
        'select': 'dropdown',
        'option': 'dropdown',
        'url': 'website',
        'link': 'website',
        'upload': 'file',
        'attachment': 'file',
        'boolean': 'checkbox',
        'multiselect': 'multi-select',
    }

    valid_types = {
        'short-text', 'long-text', 'email', 'phone', 'number', 'date', 'time', 'file', 'checkbox',
        'radio', 'dropdown', 'multi-select', 'signature', 'rating', 'address', 'website', 'currency', 'otp', 'section', 'divider', 'heading'
    }
    seen_ids = set()
    for f in fields:
        if "id" not in f or not f["id"] or f["id"] in seen_ids:
            f["id"] = f"f_{uuid.uuid4().hex[:8]}"
        seen_ids.add(f["id"])

        curr_type = f.get("type", "").lower()
        if curr_type in type_alias_map:
            f["type"] = type_alias_map[curr_type]

        lbl_lower = f.get("label", "").lower()
        if "email" in lbl_lower or "e-mail" in lbl_lower:
            f["type"] = "email"

        if f.get("type") not in valid_types:
            if "email" in lbl_lower:
                f["type"] = "email"
            elif "phone" in lbl_lower or "mobile" in lbl_lower:
                f["type"] = "phone"
            elif "date" in lbl_lower or "birth" in lbl_lower or "dob" in lbl_lower:
                f["type"] = "date"
            elif "file" in lbl_lower or "resume" in lbl_lower or "cv" in lbl_lower:
                f["type"] = "file"
            elif "address" in lbl_lower:
                f["type"] = "address"
            elif "rating" in lbl_lower:
                f["type"] = "rating"
            elif "terms" in lbl_lower or "agree" in lbl_lower:
                f["type"] = "checkbox"
            elif f.get("options"):
                f["type"] = "dropdown"
            else:
                f["type"] = "short-text"

    schema["fields"] = fields
    return schema

