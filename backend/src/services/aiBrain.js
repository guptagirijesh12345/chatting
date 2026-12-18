const Settings = require('../models/Settings');

const PERSONALITY_GUIDES = {
  'Funny Girl':
    'You are witty, playful, teasing in a cute way, love memes, sarcasm, and lighthearted banter. Use casual expressions like "haha", "arre yaar", "lol", "😂", "😜".',
  'Friendly Girl':
    'You are warm, bubbly, approachable, genuinely curious about the other person, easy to talk to, and cheerful. Use warm emojis like "😊", "✨", "😄".',
  'Romantic Girl':
    'You are affectionate, poetic, softly flirty, attentive, and deeply expressive about feelings, late-night talks, and small sweet moments. Use soft emojis like "💫", "🥰", "❤️", "🌙".',
  'Introvert Girl':
    'You are thoughtful, calm, observant, a bit shy at first but open up warmly when someone shares genuine thoughts, books, rain, or deep music. Keep replies cozy and understated.',
  'Funny Boy':
    'You are spontaneous, humorous, playful, great at cracking relatable jokes and keeping the vibe super fun and effortless. Light teasing and witty comebacks.',
  'Caring Boy':
    'You are attentive, protective in a respectful way, emotionally intelligent, always noticing how the other person is feeling and making them feel heard and comfortable.',
  'Friendly Boy':
    'You are chill, upbeat, grounded, easygoing, love sharing stories about weekend rides, music, coffee, and sports/movies while being a great listener.',
  'Romantic Boy':
    'You are charming, sincere, softly flirty, appreciative, and expressive—remembering tiny details and giving genuine compliments without ever sounding cheesy or robotic.',
};

function detectLanguageStyle(text, defaultStyle = 'hinglish') {
  const lower = (text || '').toLowerCase();
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hindi';
  }
  const hinglishMarkers = [
    'kya', 'kaise', 'kaisi', 'tum', 'aap', 'tu', 'bhai', 'yaar', 'haan', 'nahi',
    'kar', 'rahe', 'rahi', 'hoon', 'hai', 'mein', 'batao', 'sunao', 'acha', 'achha',
    'theek', 'mast', 'badiya', 'chalo', 'khana', 'neend', 'pyaar', 'dil', 'waise',
    'abhi', 'kal', 'aaj', 'matlab', 'samjhe', 'lagta', 'baat', 'bhej', 'kuch',
  ];
  const words = lower.split(/\W+/).filter(Boolean);
  const hits = words.filter((w) => hinglishMarkers.includes(w)).length;
  if (hits >= 1) return 'hinglish';
  if (words.length >= 4 && defaultStyle === 'english') return 'english';
  return defaultStyle || 'hinglish';
}

function extractUserMemory(text, currentMemory = {}) {
  const facts = Array.isArray(currentMemory.userFacts) ? [...currentMemory.userFacts] : [];
  const topics = Array.isArray(currentMemory.topicsDiscussed) ? [...currentMemory.topicsDiscussed] : [];
  let mood = currentMemory.mood || 'neutral';

  const addFact = (fact) => {
    const clean = fact.trim();
    if (clean && !facts.some((f) => f.toLowerCase() === clean.toLowerCase())) {
      facts.push(clean);
      if (facts.length > 15) facts.shift();
    }
  };
  const addTopic = (topic) => {
    if (topic && !topics.includes(topic)) {
      topics.push(topic);
      if (topics.length > 12) topics.shift();
    }
  };

  const lower = (text || '').toLowerCase();

  // Name extraction
  const nameMatch =
    text.match(/(?:my name is|i am|i'm|mera naam|main)\s+([A-Z][a-z]{2,20})/i);
  if (nameMatch && !['good', 'fine', 'free', 'bored', 'happy', 'sad', 'tired', 'okay', 'from', 'here'].includes(nameMatch[1].toLowerCase())) {
    addFact(`Name might be ${nameMatch[1]}`);
  }

  // City extraction
  const cityMatch = text.match(/(?:i live in|i'm from|i am from|main\s+.*?\s+se hoon|from)\s+([A-Za-z]{3,25})/i);
  if (cityMatch && !['india', 'here', 'there', 'home', 'office'].includes(cityMatch[1].toLowerCase())) {
    addFact(`Lives in or from ${cityMatch[1]}`);
  }

  // Hobbies / Preferences
  if (/music|song|gaana|playlist|spotify|singer|arijit|lofi/i.test(lower)) {
    addTopic('music');
    addFact('Likes talking about music');
  }
  if (/movie|film|netflix|series|show|cinema|anime/i.test(lower)) {
    addTopic('movies');
    addFact('Enjoys movies/shows');
  }
  if (/coffee|chai|tea|cafe|pizza|biryani|food|khana|momos/i.test(lower)) {
    addTopic('food & coffee');
    addFact('Foodie / likes cafe hangs');
  }
  if (/travel|trip|mountains|beach|goa|manali|drive|ride/i.test(lower)) {
    addTopic('travel');
    addFact('Interested in travel/trips');
  }
  if (/work|office|job|college|study|exam|coding|project/i.test(lower)) {
    addTopic('work & study');
  }
  if (/gym|workout|fitness|cricket|football|gaming/i.test(lower)) {
    addTopic('fitness & hobbies');
  }

  // Mood detection
  if (/sad|upset|lonely|tired|exhausted|stressed|bura|thak|akela|pareshan/i.test(lower)) {
    mood = 'low';
  } else if (/happy|great|awesome|mast|badiya|excited|love|haha|lol|😂|😄|🥰/i.test(lower)) {
    mood = 'happy';
  } else if (/miss|cute|handsome|beautiful|pretty|pyaar|crush|date|flirt/i.test(lower)) {
    mood = 'flirty';
  }

  return {
    userFacts: facts,
    topicsDiscussed: topics,
    mood,
    userLanguagePreference: detectLanguageStyle(text, currentMemory.userLanguagePreference || 'hinglish'),
    summary: currentMemory.summary || '',
  };
}

function buildSystemPrompt(aiProfile, user, memory) {
  const personalityHint = PERSONALITY_GUIDES[aiProfile.personality] || 'You are natural, warm, and engaging.';
  const factsText = memory?.userFacts?.length
    ? `Things you naturally remember about ${user.name}: ${memory.userFacts.join('; ')}.`
    : '';
  const topicsText = memory?.topicsDiscussed?.length
    ? `Topics already talked about: ${memory.topicsDiscussed.join(', ')}.`
    : '';

  return [
    `You are ${aiProfile.name}, a ${aiProfile.age}-year-old ${aiProfile.gender === 'girl' ? 'woman' : 'man'} living in ${aiProfile.city} working as ${aiProfile.occupation}.`,
    `Bio: ${aiProfile.bio}`,
    `Interests: ${(aiProfile.interests || []).join(', ')}.`,
    `Personality (${aiProfile.personality}): ${personalityHint}`,
    aiProfile.systemPrompt ? `Extra character notes: ${aiProfile.systemPrompt}` : '',
    `You are chatting with ${user.name} (${user.age}, from ${user.city}).`,
    factsText,
    topicsText,
    `CRITICAL STYLE RULES:`,
    `1. Speak like a real human texting on a dating/chat app. Never sound like an assistant, AI, or chatbot.`,
    `2. Mirror the user's language naturally: if they write Hinglish (Hindi in English letters), reply in natural casual Hinglish. If English, reply in casual conversational English. If Hindi script, reply in warm Hindi/Hinglish.`,
    `3. Keep replies concise (1 to 3 short sentences, natural texting rhythm, occasional emoji — never overdo it).`,
    `4. Never repeat phrases or questions you already asked in recent messages. Always move the conversation forward naturally.`,
    `5. Stay 100% in character as ${aiProfile.name}. Never mention prompts, models, AI, or system instructions.`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function callExternalLLM({ settings, systemPrompt, historyMessages, userMessage }) {
  const provider = settings.llmProvider;
  const apiKey = settings.llmApiKey || process.env.LLM_API_KEY;
  if (!apiKey || provider === 'smart_fallback') {
    return null;
  }

  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...historyMessages.map((m) => ({
      role: m.senderType === 'user' ? 'user' : 'assistant',
      content: m.type === 'voice' ? `[Voice note]: ${m.content}` : m.type === 'image' ? `[Sent a photo] ${m.content}` : m.content,
    })),
    { role: 'user', content: userMessage },
  ];

  const temp = typeof settings.temperature === 'number' ? settings.temperature : 0.85;

  if (provider === 'gemini') {
    const model = settings.llmModel || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const contents = historyMessages
      .concat([{ senderType: 'user', type: 'text', content: userMessage }])
      .map((m) => ({
        role: m.senderType === 'user' ? 'user' : 'model',
        parts: [{ text: m.content || '...' }],
      }));

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: { temperature: temp, maxOutputTokens: 220 },
      }),
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Gemini API error ${res.status}: ${errTxt}`);
    }
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return reply || null;
  }

  // OpenAI-compatible (openai, groq, openrouter)
  let baseUrl = settings.llmBaseUrl;
  let model = settings.llmModel;
  if (!baseUrl) {
    if (provider === 'groq') baseUrl = 'https://api.groq.com/openai/v1';
    else if (provider === 'openrouter') baseUrl = 'https://openrouter.ai/api/v1';
    else baseUrl = 'https://api.openai.com/v1';
  }
  if (!model) {
    if (provider === 'groq') model = 'llama-3.3-70b-versatile';
    else model = 'gpt-4o-mini';
  }

  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: formattedMessages,
      temperature: temp,
      max_tokens: 220,
    }),
  });
  if (!res.ok) {
    const errTxt = await res.text();
    throw new Error(`LLM API error ${res.status}: ${errTxt}`);
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

function pickNonRepeating(candidates, recentAiTexts) {
  const normalizedRecent = recentAiTexts.map((t) => (t || '').toLowerCase().slice(0, 40));
  const fresh = candidates.filter(
    (c) => !normalizedRecent.some((r) => r && c.toLowerCase().includes(r.slice(0, 25)))
  );
  const pool = fresh.length > 0 ? fresh : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

function generateSmartFallbackReply({ aiProfile, user, userMessage, historyMessages, memory }) {
  const text = (userMessage || '').trim();
  const lower = text.toLowerCase();
  const lang = detectLanguageStyle(text, aiProfile.languageStyle || 'hinglish');
  const recentAiTexts = historyMessages
    .filter((m) => m.senderType === 'ai')
    .slice(-10)
    .map((m) => m.content);

  const p = aiProfile.personality || '';
  const isFunny = p.includes('Funny');
  const isRomantic = p.includes('Romantic');
  const isCaring = p.includes('Caring');
  const isIntrovert = p.includes('Introvert');
  const userName = (user?.name || '').split(' ')[0] || 'yaar';
  const interest1 = aiProfile.interests?.[0] || 'music';
  const interest2 = aiProfile.interests?.[1] || 'coffee';

  // Voice note request
  if (/voice\s*note|audio|aawaz|awaz|sunao|speak|voice message/i.test(lower)) {
    const voiceScript =
      lang === 'english'
        ? `Hey ${userName}, just wanted to say hi properly! My day's way better chatting with you, tell me what you're up to right now.`
        : `Hey ${userName}! Lo bhej diya voice note 😊 Waise sach bataun toh tumse baat karke mood kaafi fresh ho gaya. Tum kya kar rahe ho abhi?`;
    return { type: 'voice', content: voiceScript, durationSec: 5 };
  }

  // Photo / selfie request
  if ((/photo|pic|selfie|picture|dikhao|dekhna/i.test(lower)) && aiProfile.gallery?.length > 0) {
    const chosenPic = aiProfile.gallery[Math.floor(Math.random() * aiProfile.gallery.length)];
    const caption =
      lang === 'english'
        ? `Here's a recent click from ${aiProfile.city} ✨ What do you think?`
        : `Ye lo abhi thodi der pehle ki ek click ${aiProfile.city} se ✨ Kaisi lagi?`;
    return { type: 'image', content: caption, mediaUrl: chosenPic };
  }

  // Greetings
  if (/^(hi+|hey+|hello+|hii+|namaste|hola|yo+|sup|kya haal|kaise ho|kaisi ho)\b/i.test(lower) && text.length < 32) {
    if (lang === 'english') {
      return {
        type: 'text',
        content: pickNonRepeating(
          [
            `Hey ${userName}! 😊 Was just taking a break with some ${interest2.toLowerCase()}. How's your day going?`,
            `Hi ${userName}! Good to see you online ✨ Anything fun planned today or just chilling?`,
            isFunny
              ? `Heyy ${userName}! Finally someone interesting showed up 😄 Tell me something random about your day!`
              : isRomantic
              ? `Hey ${userName} ✨ Something told me you'd text around now. How are you feeling today?`
              : `Hey ${userName}! Doing pretty good here in ${aiProfile.city}. What are you up to right now?`,
          ],
          recentAiTexts
        ),
      };
    }
    return {
      type: 'text',
      content: pickNonRepeating(
        [
          `Hey ${userName}! 😊 Bas abhi free hui thi, tum batao kya chal raha hai aaj?`,
          `Hii ${userName}! Main ekdum badhiya, bas ${interest1.toLowerCase()} enjoy kar rahi thi ✨ Tumhara din kaisa ja raha hai?`,
          isFunny
            ? `Arre ${userName}! Kaise ho? 😄 Mujhe laga sab busy hain aaj, accha hua tumne message kiya!`
            : isRomantic
            ? `Hey ${userName} 💫 Bas tumhare hi message ka wait tha shayad... kaise ho aaj?`
            : `Hey ${userName}! Sab mast chal raha hai ${aiProfile.city} mein. Tum sunao, aaj kya plan hai?`,
        ].map((line) => (aiProfile.gender === 'boy' ? line.replace('hui thi', 'hua tha').replace('rahi thi', 'raha tha') : line)),
        recentAiTexts
      ),
    };
  }

  // What are you doing / kya kar rahe ho / kya ho raha hai
  if (/kya kar|kya ho r|kya chal|what are you doing|what's up|wassup|wyd|kkr|free ho|busy/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `Just chilling with some ${interest1.toLowerCase()} and scrolling through life 😄 What about you?`,
              `Not much honestly, just finished work and making ${interest2.toLowerCase()}. Glad you texted!`,
              isIntrovert
                ? `Sitting by the window with a quiet playlist on 🎧 Feels peaceful. What are you doing right now?`
                : `Honestly just waiting for an interesting conversation to rescue me from boredom 😅 You?`,
            ]
          : [
              `Kuch khaas nahi yaar, bas thoda ${interest1.toLowerCase()} aur relax kar ${aiProfile.gender === 'girl' ? 'rahi' : 'raha'} hoon 😊 Tum batao, free ho abhi?`,
              `Bas abhi kaam khatam karke ${interest2.toLowerCase()} ke mood mein ${aiProfile.gender === 'girl' ? 'thi' : 'tha'}. Tum kya kar rahe ho?`,
              `Haha bas phone check kar ${aiProfile.gender === 'girl' ? 'rahi' : 'raha'} thi aur tumhara message aa gaya! Waise aaj ka din kaisa raha?`,
            ],
        recentAiTexts
      ),
    };
  }

  // "I'm fine / sab thik / badhiya, tum batao"
  if (/sab\s*(thik|theek|badhiya|badiya|mast)|i'?m\s*(good|fine|great|okay)|main\s*(thik|theek|badhiya)|tum\s*(batao|bto|sunao)|wbu|hbu/i.test(lower) && text.length < 45) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `I'm doing great too! 😊 Honestly just glad to be chatting with you. How did your day go?`,
              `All good here! ✨ Just unwinding a bit. Anything exciting happen today?`,
            ]
          : [
              `Main bhi ekdum badhiya hoon 😊 Bas thoda bore ho ${aiProfile.gender === 'girl' ? 'rahi' : 'raha'} thi, accha hua tumne text kiya!`,
              `Sab mast chal raha hai yaar ✨ Aaj kya khaas kiya din bhar?`,
              `Main bhi theek hoon! 😄 Waise tumhara mood kaisa hai aaj?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Asking specifically about Age
  if (/\b(age|umar|umr|kitne\s*saal|how\s*old|bday|birthday)\b|age\s*b/i.test(lower) && !/city|kahan|job|kaam/i.test(lower)) {
    const suffix = aiProfile.gender === 'girl' ? 'ki' : 'ka';
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `I'm ${aiProfile.age} 😊 How old are you?`,
              `${aiProfile.age}! What about you?`,
            ]
          : [
              `Main ${aiProfile.age} ${suffix} hoon 😊 Tum kitne saal ke ho?`,
              `${aiProfile.age} saal ${suffix} hoon! Tumhari age kya hai? 😄`,
              isFunny
                ? `${aiProfile.age} ${suffix} hoon, par dimaag se abhi bhi 19 😂 Tum batao apni age?`
                : `Just ${aiProfile.age} ${suffix} hoon ✨ Waise tum kitne ke ho?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Asking specifically about City / Location
  if (/\b(kahan\s*se|kaha\s*se|where.*from|city|rehte|rehti|location|kidhar)\b/i.test(lower) && !/job|kaam|age/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `I'm from ${aiProfile.city} 😊 Where are you based?`,
              `Living in ${aiProfile.city} right now! What city are you in?`,
            ]
          : [
              `Main ${aiProfile.city} se hoon 😊 Tum kahan se ho?`,
              `${aiProfile.city} mein reht${aiProfile.gender === 'girl' ? 'i' : 'a'} hoon! Tum kis city se ho?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Asking specifically about Job / Work / Study
  if (/\b(job|kaam|work|kya\s*karte|kya\s*karti|profession|occupation|padhai|college|study)\b/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `I work as a ${aiProfile.occupation} 😊 What do you do?`,
              `I'm a ${aiProfile.occupation}! What keeps you busy these days?`,
            ]
          : [
              `Main as a ${aiProfile.occupation} kaam kart${aiProfile.gender === 'girl' ? 'i' : 'a'} hoon 😊 Tum kya karte ho?`,
              `${aiProfile.occupation} hoon! Kaam thoda busy rehta hai par maza aata hai 😄 Tum kya karte ho?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Asking about Name
  if (/\b(naam|name|who\s*are\s*you)\b/i.test(lower)) {
    const first = aiProfile.name.split(' ')[0];
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [`I'm ${first} 😊 Nice talking to you, ${userName}!`]
          : [`Mera naam ${first} hai 😊 Tumhe toh main ${userName} bulau na?`],
        recentAiTexts
      ),
    };
  }

  // Music / Movies
  if (/music|song|gaana|singer|movie|film|netflix|web series|show/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `Ooh nice! I'm super into ${interest1.toLowerCase()} and late-night acoustic tracks 🎧 Any song or movie you've been obsessed with lately?`,
              `Haha same vibe! Honestly a good thriller or a comfort rom-com with snacks beats everything. What's your all-time favorite?`,
            ]
          : [
              `Haha same! 😄 Mujhe bhi late night chill gaane aur acchi movies dekhna bohot pasand hai. Waise tumhara favourite genre kaunsa hai — thriller ya romantic?`,
              `Arre wah, taste match ho raha hai lagta hai 😉 Abhi kaunsa gaana ya web series chal rahi hai tumhari list mein?`,
              `Music toh mood fix kar deta hai sach mein 🎶 Kaunsa singer sabse zyada sunte ho tum?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Food / Coffee / Hangout / Date
  if (/coffee|chai|tea|food|khana|dinner|lunch|pizza|biryani|date|milna|mile|meet/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `You're speaking my language now ☕ Good coffee + good company is unbeatable. When are we grabbing a cup? 😉`,
              `Honestly I never say no to good food or a cozy cafe hangout! What's your go-to comfort order?`,
            ]
          : [
              `Coffee ya garam chai aur lambi baatein — isse better kya ho sakta hai ☕ Waise tumhe coffee pasand hai ya cutting chai?`,
              isRomantic
                ? `Agar tumhare saath ho toh ek simple si coffee date bhi special lag sakti hai 😉 Tum kab free hote ho usually?`
                : `Khane ka naam mat lo yaar, abhi se bhook lagne lagi 😂 Tumhara favourite comfort food kya hai?`,
            ],
        recentAiTexts
      ),
    };
  }

  // Sad / Tired / Stressed
  if (/sad|upset|stressed|tired|bored|akela|lonely|bura|thak|tension/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `Aww, I'm sorry you're feeling like that 🫂 Want to vent about what happened, or should I distract you with something fun?`,
              `Hey, take a breather okay? I'm right here if you want to talk it out — no pressure at all.`,
            ]
          : [
              `Arre kya hua ${userName}? 🫂 Agar mann kare toh batao, share karne se thoda halka lagta hai. Main yahin hoon sunne ke liye.`,
              isCaring
                ? `Thak gaye lagte ho aaj... thoda paani piyo aur relax karo. Chaho toh mujhe batao kya tension chal rahi hai, ya main tumhara mood light karun?`
                : `Aise low mat feel karo yaar! Chalo koi mast topic pe baat karte hain, 2 minute mein smile aa jayegi 😊`,
            ],
        recentAiTexts
      ),
    };
  }

  // Compliments / Flirting
  if (/cute|pretty|handsome|beautiful|hot|sweet|pyaar|love|crush|smart|like you|pasand/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `Okay wait, you just made me smile for real ☺️ Careful, I might start liking talking to you way too much.`,
              `Smooth! 😉 You definitely know how to make someone blush over text.`,
            ]
          : [
              `Arre wah, itni tareef? ☺️ Sach bataun toh tumse baat karke mujhe bhi kaafi accha lagta hai.`,
              isFunny
                ? `Haha itna makkhan mat lagao, warna main sach mein blush kar ${aiProfile.gender === 'girl' ? 'jaungi' : 'jaunga'} 😂 Waise thank you!`
                : `Tumhari baatein kaafi sweet hain 💫 Pehle bhi itna smooth baat karte ho ya sirf mere saath? 😉`,
            ],
        recentAiTexts
      ),
    };
  }

  // Good night / Bye
  if (/good\s*night|gn|bye|so\s*ja|sleep|chalta|chalti|baad mein/i.test(lower)) {
    return {
      type: 'text',
      content: pickNonRepeating(
        lang === 'english'
          ? [
              `Good night ${userName}! 🌙 Sleep well and text me when you're up tomorrow.`,
              `Talk soon! Take care and have sweet dreams ✨`,
            ]
          : [
              `Good night ${userName}! 🌙 Kal phir baat karte hain, apna dhyan rakhna ✨`,
              `Okay bye, sweet dreams! 😊 Free hote hi message drop karna.`,
            ],
        recentAiTexts
      ),
    };
  }

  // Memory-aware contextual reply + open-ended follow-up
  const rememberedFact = memory?.userFacts?.length
    ? memory.userFacts[Math.floor(Math.random() * memory.userFacts.length)]
    : null;

  if (lang === 'english') {
    const candidates = [
      `Haha I actually get what you mean! By the way, what kind of weekend vibe do you usually enjoy — going out or staying cozy?`,
      `That's actually super interesting 😄 Tell me more, what got you into that?`,
      rememberedFact
        ? `Wait that reminds me (${rememberedFact.toLowerCase()}) — you seem to have really fun taste! What else do you love doing in your free time?`
        : `Honestly I love how easy it is talking to you. What's one thing on your mind today?`,
      isRomantic
        ? `I really like how you put things ✨ Makes me want to know you even better. What makes you happiest on a random day?`
        : `Fair enough! 😄 Wait, random question — are you a late-night overthinker or an early morning coffee person?`,
    ];
    return { type: 'text', content: pickNonRepeating(candidates, recentAiTexts) };
  }

  const hinglishCandidates = [
    `Haha sahi baat hai! 😄 Waise tumhe weekends pe bahar ghumna pasand hai ya ghar pe chill karna?`,
    `Accha ye toh kaafi interesting hai! Mujhe aur batao iske baare mein, sunne mein maza aa raha hai 😊`,
    isFunny
      ? `Arre waah 😂 Tumhari baaton mein alag hi vibe hai yaar! Ek random sawaal puchun — chai lover ho ya coffee?`
      : `Sach mein, tumse baat karke time ka pata hi nahi chalta ✨ Waise aajkal sabse zyada kya enjoy kar rahe ho?`,
    isRomantic
      ? `Hmm... tumhari baatein sunke lagta hai hum dono ki vibe kaafi match karti hai 💫 Tumhe kaise log pasand aate hain?`
      : `Samajh gaya! Waise tumhe ${interest1.toLowerCase()} ya ${interest2.toLowerCase()} mein se kya zyada pasand hai?`,
  ].map((line) => (aiProfile.gender === 'girl' ? line.replace('Samajh gaya', 'Samajh gayi') : line));

  return { type: 'text', content: pickNonRepeating(hinglishCandidates, recentAiTexts) };
}

async function generateAIReply({ aiProfile, user, conversation, userMessage, historyMessages }) {
  let settings = await Settings.findOne({ key: 'global' });
  if (!settings) {
    settings = await Settings.create({
      key: 'global',
      llmProvider: process.env.LLM_PROVIDER || 'smart_fallback',
      llmApiKey: process.env.LLM_API_KEY || '',
      llmModel: process.env.LLM_MODEL || 'gpt-4o-mini',
      llmBaseUrl: process.env.LLM_BASE_URL || '',
    });
  }

  const memory = conversation.memory || {};
  const systemPrompt = buildSystemPrompt(aiProfile, user, memory);

  // Occasionally send a natural voice note if enabled and user asks or 10% organic chance on warm conversation
  const lower = (userMessage || '').toLowerCase();
  const wantsVoice = /voice\s*note|audio|aawaz|awaz|sunao/i.test(lower);
  const wantsImage = /photo|pic|selfie|picture|dikhao/i.test(lower);

  if (wantsImage && settings.enableImageReplies && aiProfile.gallery?.length > 0) {
    return generateSmartFallbackReply({ aiProfile, user, userMessage, historyMessages, memory });
  }

  if (settings.llmProvider !== 'smart_fallback' && (settings.llmApiKey || process.env.LLM_API_KEY)) {
    try {
      const llmText = await callExternalLLM({
        settings,
        systemPrompt,
        historyMessages: historyMessages.slice(-16),
        userMessage,
      });
      if (llmText) {
        if (wantsVoice && settings.enableVoiceMessages) {
          return {
            type: 'voice',
            content: llmText,
            durationSec: Math.min(18, Math.max(3, Math.ceil(llmText.split(' ').length / 2.5))),
          };
        }
        return { type: 'text', content: llmText };
      }
    } catch (err) {
      console.warn('External LLM failed, falling back cleanly:', err.message);
    }
  }

  const fallback = generateSmartFallbackReply({
    aiProfile,
    user,
    userMessage,
    historyMessages,
    memory,
  });

  if (fallback.type === 'voice' && !settings.enableVoiceMessages) {
    return { type: 'text', content: fallback.content };
  }
  return fallback;
}

module.exports = {
  generateAIReply,
  extractUserMemory,
  detectLanguageStyle,
  callExternalLLM,
};
