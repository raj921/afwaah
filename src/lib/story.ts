// The sample rumour, written by hand. Each teller changes exactly one word of the English line.
export type Lang = 'en' | 'hi'
export type Line = [before: string, word: string, after: string]

/** A language a toy speaks, with its Bulbul voice. */
export type Tongue = { code: string; tongue: Record<Lang, string>; voice: string }

/** `second` is what a toy speaks on the other road. The sample always takes the first road. */
export const STORY: (Tongue & { second?: Tongue; line: string; who: Record<Lang, string>; why: Record<Lang, string>; gloss: Record<Lang, Line> })[] = [
  { code: 'hi', tongue: { en: 'Hindi', hi: 'हिन्दी' }, voice: 'ashok_hi_character', line: 'राजा छींक रहे हैं।', who: { en: 'Palace cook', hi: 'महल का रसोइया' }, why: { en: 'told a friend, in trust', hi: 'भरोसे में दोस्त को बताया' }, gloss: { en: ['The king is ', 'sneezing', '.'], hi: ['राजा ', 'छींक रहे', ' हैं।'] } },
  { code: 'bn', tongue: { en: 'Bengali', hi: 'बांग्ला' }, voice: 'arnab_bn_conversation', second: { code: 'od', tongue: { en: 'Odia', hi: 'ओड़िया' }, voice: 'niranjan_or_companion' }, line: 'রাজা অসুস্থ।', who: { en: 'Chai stall regular', hi: 'चाय की दुकान वाला' }, why: { en: 'wanted attention', hi: 'सबका ध्यान चाहिए था' }, gloss: { en: ['The king is ', 'sick', '.'], hi: ['राजा ', 'बीमार', ' हैं।'] } },
  { code: 'ta', tongue: { en: 'Tamil', hi: 'तमिल' }, voice: 'aravind_ta_suspense', second: { code: 'ml', tongue: { en: 'Malayalam', hi: 'मलयालम' }, voice: 'midhun_ml_companion' }, line: 'ராஜா கவலைக்கிடம்.', who: { en: 'Auto driver', hi: 'ऑटो वाला' }, why: { en: 'was afraid', hi: 'डर गया था' }, gloss: { en: ['The king is ', 'critical', '.'], hi: ['राजा ', 'नाज़ुक', ' हैं।'] } },
  { code: 'te', tongue: { en: 'Telugu', hi: 'तेलुगु' }, voice: 'kavitha_te_conversation', second: { code: 'gu', tongue: { en: 'Gujarati', hi: 'गुजराती' }, voice: 'pooja_gu_conversational' }, line: 'రాజు చనిపోతున్నారు.', who: { en: 'Colony auntie', hi: 'कॉलोनी की आंटी' }, why: { en: 'meant well', hi: 'भला चाहती थीं' }, gloss: { en: ['The king is ', 'dying', '.'], hi: ['राजा ', 'मर रहे', ' हैं।'] } },
  { code: 'mr', tongue: { en: 'Marathi', hi: 'मराठी' }, voice: 'nilesh_mr_conversation', second: { code: 'pa', tongue: { en: 'Punjabi', hi: 'पंजाबी' }, voice: 'anand_pa_conversation' }, line: 'राजा गेले!', who: { en: 'Radio jockey', hi: 'रेडियो जॉकी' }, why: { en: 'was having fun', hi: 'मज़े ले रहा था' }, gloss: { en: ['The king is ', 'gone', '!'], hi: ['राजा ', 'चले गए', '!'] } },
  { code: 'kn', tongue: { en: 'Kannada', hi: 'कन्नड़' }, voice: 'prajwal_kn_narration', line: 'ರಾಜರು ಸತ್ತಿದ್ದಾರೆ!', who: { en: 'News anchor', hi: 'न्यूज़ एंकर' }, why: { en: 'needed ratings', hi: 'रेटिंग चाहिए थी' }, gloss: { en: ['The king is ', 'dead', '!'], hi: ['राजा ', 'मर गए', '!'] } },
]

/** The six languages of one story. Two stories on different roads use all ten. */
export const road = (second: boolean): Tongue[] => STORY.map((toy) => (second && toy.second) || toy)
/** Every language's name by its code. */
export const TONGUES = Object.fromEntries([...road(false), ...road(true)].map(({ code, tongue }) => [code, tongue]))

export const LAST = STORY.length - 1
/** What the newsroom screen says in the sample. */
export const HEADLINE = 'ಸತ್ತಿದ್ದಾರೆ'
/** Seconds: the parrot flies in, whispers, then the teller speaks and the news has time to spread before it flies on. */
export const FLIGHT = 2.1
export const LISTEN = 0.8
export const SPEAK = 4.2

export const COPY = {
  en: {
    title: 'Nobody lied. Everyone changed one word.',
    lede: 'Whisper one harmless line. Six toys pass it on through a noisy crowd, each in another language, and a country believes it.',
    whisper: 'Whisper your own line',
    another: 'Whisper another line',
    play: 'Watch a sample',
    skip: 'Skip to the end',
    type: 'Type it instead',
    photo: 'Use a photo',
    looking: 'The cook is looking at your photo',
    yours: 'Your photo',
    read: 'Your photo says',
    seen: 'In your photo',
    nophoto: 'That picture would not open. Try a JPG or PNG.',
    twist: 'Biggest twist',
    hint: 'Say something small and silly, like “the milkman came late”. You have six seconds, in any Indian language or English.',
    privacy: 'Sarvam turns your voice or photo into text. We save neither, but Sarvam may keep a photo for up to 45 days.',
    whispering: 'The cook is listening',
    send: 'Pass it on',
    cancel: 'Cancel',
    field: 'Your harmless line',
    example: 'The milkman came late today',
    leaning: 'The cook is thinking about what you said',
    said: 'You said',
    misheard: 'Misheard in the crowd as',
    renamed: 'We swapped the name for a job, so nobody real is in it.',
    unclear: 'The cook could not make that out. Try one short, clear sentence.',
    unsafe: 'That one could hurt someone if it spread. Try something small, like a neighbour’s new pressure cooker.',
    named: 'Leave names out of it, and try again.',
    busy: 'Too many rumours right now. Wait a few minutes, or watch the sample.',
    failed: 'The line dropped. Check your connection and try again.',
    nomic: 'The microphone is not available, so type your line here.',
    quiet: 'The rumour stopped here.',
    heard: 'have heard it',
    note: 'A made-up country. No real people.',
    pick: 'Pick a person to see what they changed.',
    broke: 'What broke?',
    back: 'Back to the story',
    lost: (n: number, all: number) => (n ? `The crowd swallowed ${n} of ${all} words.` : 'Every word got through the crowd.'),
    how: 'Each voice first played with the crowd 8 decibels louder. This is what Saaras could still make out. Crossed-out words were lost or changed.',
    heardAs: 'Saaras heard',
    nothing: 'nothing',
    worst: (tongue: string) => `${tongue} lost the most.`,
    eased: (under: number) => `Got through once the crowd dropped to ${under} decibels louder.`,
    drowned: 'Never got through, so the next toy was told the line directly.',
    theme: 'Switch between night and morning',
    sound: 'Voices',
    world: 'A toy country of lacquered wooden people. Drag to turn it.',
    broken: 'Your browser could not draw the 3D country. The story still works.',
  },
  hi: {
    title: 'किसी ने झूठ नहीं बोला। सबने बस एक शब्द बदला।',
    lede: 'एक मामूली बात फुसफुसाइए। छह खिलौने उसे शोर भरी भीड़ में, अलग-अलग भाषाओं में आगे बढ़ाते हैं, और पूरा देश यक़ीन कर लेता है।',
    whisper: 'अपनी बात फुसफुसाइए',
    another: 'एक और बात फुसफुसाइए',
    play: 'नमूना देखिए',
    skip: 'सीधे अंत पर जाएँ',
    type: 'लिखकर बताइए',
    photo: 'फ़ोटो से बताइए',
    looking: 'रसोइया आपकी फ़ोटो देख रहा है',
    yours: 'आपकी फ़ोटो',
    read: 'आपकी फ़ोटो में लिखा है',
    seen: 'आपकी फ़ोटो में',
    nophoto: 'यह तस्वीर नहीं खुली। JPG या PNG आज़माइए।',
    twist: 'सबसे बड़ा मोड़',
    hint: 'कुछ छोटा और मज़ेदार कहिए, जैसे “दूधवाला देर से आया”। आपके पास छह सेकंड हैं, किसी भी भारतीय भाषा या अंग्रेज़ी में।',
    privacy: 'Sarvam आपकी आवाज़ या फ़ोटो को शब्दों में बदलता है। हम कुछ नहीं सहेजते, पर Sarvam फ़ोटो को 45 दिन तक रख सकता है।',
    whispering: 'रसोइया सुन रहा है',
    send: 'आगे बढ़ाइए',
    cancel: 'रहने दें',
    field: 'आपकी मामूली बात',
    example: 'दूधवाला आज देर से आया',
    leaning: 'रसोइया आपकी बात सोच रहा है',
    said: 'आपने कहा',
    misheard: 'भीड़ में ग़लत सुना',
    renamed: 'हमने नाम की जगह एक काम लिख दिया, ताकि इसमें कोई असली इंसान न हो।',
    unclear: 'रसोइया समझ नहीं पाया। एक छोटा और साफ़ वाक्य आज़माइए।',
    unsafe: 'यह बात फैली तो किसी को चोट पहुँच सकती है। कुछ छोटा कहिए, जैसे पड़ोसी का नया प्रेशर कुकर।',
    named: 'नाम हटाकर फिर से कहिए।',
    busy: 'अभी बहुत सारी अफ़वाहें चल रही हैं। कुछ मिनट रुकिए, या नमूना देखिए।',
    failed: 'संपर्क टूट गया। इंटरनेट देखकर फिर कोशिश कीजिए।',
    nomic: 'माइक नहीं मिला, इसलिए अपनी बात यहाँ लिखिए।',
    quiet: 'अफ़वाह यहीं रुक गई।',
    heard: 'लोग सुन चुके हैं',
    note: 'देश काल्पनिक है। कोई असली व्यक्ति नहीं।',
    pick: 'किसी को चुनिए और देखिए उसने क्या बदला।',
    broke: 'क्या टूटा?',
    back: 'कहानी पर लौटें',
    lost: (n: number, all: number) => (n ? `भीड़ ${all} में से ${n} शब्द निगल गई।` : 'भीड़ में से हर शब्द पहुँच गया।'),
    how: 'हर आवाज़ पहले 8 डेसिबल ज़्यादा शोर में चलाई गई। Saaras को तब यह समझ आया। कटे हुए शब्द खो गए या बदल गए।',
    heardAs: 'Saaras ने सुना',
    nothing: 'कुछ नहीं',
    worst: (tongue: string) => `सबसे ज़्यादा शब्द ${tongue} में खोए।`,
    eased: (under: number) => `शोर घटकर ${under} डेसिबल ज़्यादा रहा, तब बात पहुँची।`,
    drowned: 'बात पहुँची ही नहीं, इसलिए अगले खिलौने को सीधे बताई गई।',
    theme: 'रात और सुबह के बीच बदलें',
    sound: 'आवाज़ें',
    world: 'लकड़ी के रंगीन खिलौना लोगों का देश। घुमाने के लिए खींचें।',
    broken: 'आपका ब्राउज़र 3D देश नहीं दिखा सका। कहानी फिर भी चलेगी।',
  },
} satisfies Record<Lang, Record<string, string | ((...of: never[]) => string)>>
