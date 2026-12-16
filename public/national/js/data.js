// National Level 2.0 — content. Courses, lessons and knowledge checks are the
// real National Level curriculum (exported from the live app, read-only).
// Quiz rows: [question, options, correctIndex, explanation]

const Q = (q, o, a, x) => ({ q, o, a, x });

export const COURSES = [
  {
    slug: 'guest-sheet', name: 'The Guest Sheet & Trade Walk', short: 'Guest Sheet',
    tagline: 'The seven steps that never get skipped — from the receptionist desk to the desk for numbers.',
    tags: ['new', 'process', 'trade', 'discovery'], level: 'Foundation', reel: null,
    art: 'linear-gradient(135deg,#0f3d5c,#1b1550 60%,#3a1d5c)', glyph: 'clipboard',
    lessons: [
      { t: 'The Lot: Customer Parking to the Trade Line', d: 'A 3D walk of the City Kia lot: customer parking, the trade line, and the exact route for the trade — around the back. Grab your forms first, every time.', s: 126, qz: [
        Q("Your guest's trade is sitting in customer parking out front and it's time for the appraisal. What's the correct move?", ['Leave it in customer parking and give the appraiser the keys', 'Drive it straight across the front of the showroom into the trade line', 'Ride with your guest in their car around the back — west, north, east, then down into the trade line', 'Ask the guest to meet you at the service drive'], 2, 'Trades go around the back: west along the south drive, north behind service, east across the north side, then down into the trade line.'),
        Q('Which of these is correct about the City Kia lot?', ['Customer parking is the lot in front on the southeast corner; the trade line runs along the east side of the showroom', 'Customer parking is the north lot; the trade line is on the southeast corner', 'Customer parking and the trade line are the same row', 'The trade line is behind service on the west side'], 0, 'Customer parking is the rectangular lot out front on the southeast corner. The trade line is the row along the east side of the showroom.'),
        Q('On the drive around the back, you hear grinding brakes and see a warning light. What do you do with that?', ['Ignore it — the appraiser will find it', 'Bring it up with the guest to lower expectations right away', 'Note it so it goes on the appraisal form', 'Only mention it if the guest asks'], 2, 'That drive is a free test drive of their trade. Everything you notice goes on the appraisal form.'),
      ] },
      { t: 'Front of the Guest Sheet', d: 'Every highlighted field, filled out live in Edison\'s own words — the time, a hesitant guest\'s address, naming the lead source, credit score without pre-qualifying, and the trade.', s: 301, qz: [
        Q('Why does the time your guest arrived go on the front of the guest sheet?', ["It's required for the dealer's insurance", "It tracks how long they've been in front of you, so you manage your time and theirs", 'It decides who gets the up', 'The desk uses it to set the APR'], 1, 'Writing the time lets you track how long that customer has been there — managing not only your time, but theirs too.'),
        Q("A guest is hesitant to give their address because they think you'll pull their credit. What do you do?", ['Explain the address is required and keep pushing', 'Skip the address and the zip code', "Don't push — say they don't have to give the full address and ask for their zip code", 'Ask for their social security number instead'], 2, "\"You don't have to give me your full address — totally understand. Just to give me an idea, do you know your zip code?\""),
        Q("Your guest came in from a TrueCar lead. How do you handle 'How did you hear about us?'", ["Write 'Internet' — that's specific enough", "Write 'TrueCar' everywhere — the guest sheet, to your desk, and on the deal jacket", 'Leave it blank since the BDC logged it', "Write 'Walk-in'"], 1, 'Be specific. TrueCar charges the dealership for referrals that purchase, so make TrueCar clear everywhere.'),
        Q("What's the best way to bring up credit score?", ['Ask it first so you can pre-qualify them', "Once you've built trust: 'Last time you checked, do you recall what your score was?'", 'Never ask; let finance find out', 'Ask them to pull it up on their phone'], 1, "If customers feel pre-qualified, their guard goes up. When the trust is there, ask about the last time they checked."),
      ] },
      { t: 'The Back: Discovery Before Selection', d: 'Wants, needs, trade, goals and the one color to stay away from — the wording that gets real answers, before you ever select a vehicle.', s: 594, qz: [
        Q('How do you ask about wants?', ["'What features do you need?'", "'What are some features you would like to have that are not a deal breaker if you don't have it?'", "'What's your dream car?'", "'Do you want the top trim?'"], 1, "If the car you show them is missing a 'want,' they've already told you it isn't a deal breaker."),
        Q('Which question moves the guest into needs?', ["'What's your budget?'", "'What are your absolute must-haves — your non-negotiables in your next vehicle?'", "'Which color do you like?'", "'How much do you owe?'"], 1, 'Ask for the absolute must-haves. Often the guest gives you their true needs — safety, seven seats, cargo space.'),
        Q("The guest rates their trade a 6 out of 10. What's your next question?", ["'So your car isn't worth much.'", "'What would it take to make it a 10?'", "'Are you sure it's not a 4?'", 'Move on to the goals'], 1, "They'll tell you what's wrong with the car before you even see it — and they're the ones saying it, not you."),
      ] },
      { t: 'The Appraisal Form', d: 'Every highlighted field, exact dash mileage, the right way to ask "why now," the VIN, accidents, and marking damage with your customer.', s: 334, qz: [
        Q("Where does the trade's mileage on the appraisal come from?", ['The guest sheet', "The customer's best guess", "Exactly what's on the dash when you pull the vehicle around — no rounding", 'The last service receipt'], 2, "Don't guess and don't round. Make it exact and current to what's on the dash."),
        Q("How do you get the answer for 'Why now?' on the appraisal?", ["Ask 'Why now?'", "Ask 'Why are you trading it in?'", "Ask 'What made you decide that right now was the perfect time for you and your family?'", 'Skip it'], 2, "'Why' breeds defensiveness. A transition question invites a story instead."),
        Q('How should you ask about paintwork or accidents?', ["'Has this car been wrecked?'", "'Has this vehicle ever been in an accident that you know of?'", "Don't ask — the history report covers it", "'How bad was the accident?'"], 1, "Many pre-owned buyers don't know about an accident before their ownership, so ask 'that you know of'."),
      ] },
      { t: 'Putting It Together', d: 'The full seven-step process in order — from grabbing your forms at the receptionist desk to walking to the desk for numbers.', s: 81, qz: [
        Q('What is step one of the process?', ['Greet the guest', 'Grab a guest sheet and an appraisal form at the receptionist desk', 'Select a vehicle', 'Walk the trade'], 1, 'Before you greet anyone, grab your forms at the receptionist desk.'),
        Q('Put these in order: (A) select the vehicle, (B) back of the guest sheet, (C) front of the guest sheet, (D) trade around the back.', ['C → B → A → D', 'A → C → B → D', 'C → A → B → D', 'B → C → D → A'], 0, 'Front of the guest sheet, then the back (discovery), then select the vehicle, then take the trade around the back.'),
        Q('When do you walk to the desk for numbers?', ['As soon as the guest picks a car', 'After the test drive, before the appraisal', 'Only after the guest sheet, the full appraisal and signatures are complete', 'Whenever the desk calls you'], 2, 'Signatures — then, and only then, you walk to the desk for numbers.'),
      ] },
    ],
  },
  {
    slug: 'walkarounds', name: 'Walkarounds', short: 'Walkarounds',
    tagline: 'Build so much value it becomes almost impossible to say no — including both national-final deliveries.',
    tags: ['walkaround', 'delivery', 'value', 'contest', 'discovery'], level: 'Core', reel: 'walkaround',
    art: 'linear-gradient(135deg,#3a1d5c,#1b1550 55%,#5c3a12)', glyph: 'car',
    lessons: [
      { t: 'Intro to Walkaround Training', d: 'Why the walkaround decides the deal: tailoring to wants and needs, and a delivery that reinstills knowledge.', s: 172, qz: [
        Q("A salesperson new to City Kia is about to begin a walkaround. What should be their primary focus?", ['Quickly listing all features so no detail is missed', "Tailoring the information to the customer's wants and needs", 'Demonstrating all the advanced technology to impress', "Asking if they've already researched features online"], 1, "Edison emphasizes tailoring the walkaround to the customer's wants and needs to build value."),
        Q('What is a key purpose of the delivery process?', ['Complete the paperwork as quickly as possible', 'Ensure the customer understands all features — which also helps survey scores', 'Upsell accessories and service packages', 'Introduce the customer to service staff'], 1, 'A proper delivery reinstills knowledge and ensures no feature is hard for the customer to use.'),
        Q("What makes it 'almost impossible for somebody to say no'?", ['The deepest discount possible', 'Your personal sales achievements', "Building so much value in the vehicle and the customer's perception of it", 'Emphasizing limited availability'], 2, "\"Build so much value that it becomes almost impossible for somebody to say no.\""),
      ] },
      { t: 'Pt. 2 Guest Sheet / Fact Finding', d: 'Active listening, opening the research conversation, and introducing certified pre-owned without a fight.', s: 666, qz: [
        Q("A customer says, 'My daughter is turning 16, and I want something safe and reliable.' Best active-listening response?", ["'Great, we have many reliable and safe cars here.'", "'So, you're looking for a safe and reliable vehicle for your daughter to get from point A to point B.'", "'Safety is a top priority for 16-year-olds.'", "'Let me show you our latest safety ratings.'"], 1, 'Repeat back the most important things they said to confirm understanding and show you care.'),
        Q('When a customer first sits down, how do you start fact-finding about vehicles?', ["'What model are you interested in?'", "'What's your budget?'", "'Tell me, what have you done a lot of your research on before coming here?'", "'New or pre-owned?'"], 2, "Start with their research to gauge preferences without jumping to specifics."),
        Q("They've only looked at new Sportages. How do you introduce certified pre-owned?", ["'Have you considered our certified pre-owned Sportages?'", "'If it could save you thousands and was newer with low mileage, would you be against the option of a certified pre-owned?'", "'We also have pre-owned if new isn't in your budget.'", "'Most people research both, have you?'"], 1, "'Would you be against' gives the guest control and triggers a 'no' that moves you forward."),
      ] },
      { t: 'Pt. 3 The Walkaround / Tailored Presentation', d: 'Hot buttons, Feature → Function → Benefit, and features that solve the problem the guest told you about.', s: 991, qz: [
        Q('A customer is bored with their current vehicle. What should you prioritize in the walkaround?', ['General specs like engine size and fuel economy', 'Features that are significant, exciting upgrades from their current vehicle', 'Every single feature regardless of interest', 'Resale value and warranty'], 1, "Tailor the walkaround to their hot buttons — for a bored owner, the upgrades."),
        Q('A Telluride Hybrid SX Prestige shopper struggles with tight parking spaces. Which feature do you highlight?', ['The hybrid powertrain horsepower', 'Ergo Motion massage seats', 'Remote forward and back movement using the key fob', 'The Meridian sound system'], 2, 'Demonstrate the fob moving the vehicle forward and back to get out of tight spaces.'),
        Q('Presenting the Ergo Motion seats, what approach makes it impactful?', ["State the feature's name and move on", 'Explain the function, then immediately how it benefits this customer', 'Only mention top-trim exclusives', 'Skip comfort features'], 1, 'Feature, function, benefit — always land how it benefits the customer.'),
      ] },
      { t: 'Pt. 4 Key Takeaway', d: 'Listen first, tailor everything, and close the client on every step of the sale.', s: 142, qz: [
        Q('An overwhelmed shopper walks in. What is the most important immediate action?', ['Show the most advanced tech', 'Ask about her lifestyle and actively listen', 'Suggest a test drive', 'Hand her a brochure'], 1, 'Take a moment to listen and tailor your approach to her needs.'),
        Q('A customer asks a highly technical engine question. How do you respond?', ["Admit you don't know every detail, and explain the function and benefit to them", 'Excuse yourself to ask a mechanic', 'Give a highly technical explanation', "Tell them it isn't necessary"], 0, "You don't need every nook and cranny — you need to be good enough at your craft to tailor it."),
        Q('A customer hesitates to take a test drive. Most effective move?', ['Offer a discount', 'Mention your quota', 'Close them on that step by explaining what the test drive does for them', 'Switch to a pricier model'], 2, 'Closing the client on every step matters more than rushing the final close.'),
      ] },
      { t: '2026 National Skills That Inspire Delivery', d: 'Final round of the 2026 Kia National Skills That Inspire contest — the 1st-place delivery.', s: 614, qz: [
        Q("Delivering a Telluride X-Line SX Prestige Hybrid to Avery, which feature emphasizes comfort on long trips?", ['The measuring tool in the trunk', 'Dual wireless chargers', 'The Ergo-Motion massage seats', 'The exterior color'], 2, 'Ergo-Motion seats prevent fatigue on long-distance trips.'),
        Q('What did the salesperson do during the test drive to make seating convenient for Avery?', ['Programmed her home address', 'Saved her seat, mirror and steering settings as memory seat one', 'Showed voice commands', 'Explained heated seats'], 1, 'Her adjusted settings were saved to memory seat one after the test drive.'),
        Q('What cargo-area feature did the salesperson highlight for a detail-oriented guest?', ['Remote liftgate close', 'A light bright enough for detailed work — even selfies', 'A pet compartment', 'Meridian surround'], 1, 'The rear light is bright enough to see what you\'re doing late at night.'),
      ] },
      { t: '2025 National Skills That Inspire Delivery', d: 'Final round of the 2025 contest — the 2nd-place national delivery.', s: 589, qz: [
        Q('Jordan traded a luxury sedan for a Telluride and calls it a culture shock. How do you reassure her?', ["Every SUV feels strange at first", 'Point out how much she saved', "She didn't downgrade: it kept her space, status, tech and identity — not a step forward, a step above", 'Skip it'], 2, "\"That's not a step forward, it's a step above.\""),
        Q('A guest travels for business with family or partners. Where does the delivery start, and why?', ["The driver's seat", 'At the back: the sliding cargo cover and reclining third row', 'Under the hood', 'The infotainment screen'], 1, 'She travels a lot — start where her life happens: luggage and passengers.'),
        Q('She loves podcasts but passengers nap. Which feature fits?', ['Quiet Mode, focusing sound up front', '360-degree camera', 'Sounds of Nature', 'Auto-close tailgate'], 0, 'Quiet Mode keeps her podcast going without waking the back seats.'),
      ] },
    ],
  },
  {
    slug: 'psychology', name: 'The Psychology of the Sale', short: 'Psychology',
    tagline: 'No is the new yes. Kill the "why." Name the feeling. Stop sounding like the other guy.',
    tags: ['objections', 'psychology', 'price', 'rapport', 'closing'], level: 'Advanced', reel: 'psychology',
    art: 'linear-gradient(135deg,#5c1340,#1b1550 55%,#2a0f5c)', glyph: 'brain',
    lessons: [
      { t: 'No Is the New Yes', d: 'Design your questions so "no" is the answer that moves the deal forward.', s: 147, qz: [
        Q('A guest walks the front line, hands in pockets. Which opener follows the lesson?', ["'Would you like to take a look at the new Sportage today?'", "'Would it be a terrible idea to take a quick look at the Sportage while you're here?'", "'You're ready to see the new Sportage, right?'", "'What's it going to take?'"], 1, 'A no-oriented question lets him say "No, not at all" and still feel in control.'),
        Q("You ask 'Would you like to look at the Sportage?' and he says 'Just looking.' What's going on?", ['He chose another model', 'Your question was too long', 'He only wants price', 'Saying yes feels like committing, so he protects himself with no'], 3, 'The question felt like a trap, so he defended himself with no.'),
        Q('After the test drive, you want the guest to sit down for numbers. Best question?', ["'Would you be against sitting down for five minutes so you leave with real numbers?'", "'Are you ready to buy today?'", "'You'd want to see the numbers, wouldn't you?'", "'Can we sit down and go over numbers?'"], 0, '"No, I\'m not against that" feels safe — and gets you to the desk.'),
        Q("A guest went quiet after her test drive. Which text does the lesson recommend?", ["'Are you ready to move forward this week?'", "'Just checking in!'", "'Have you given up on getting into a new Sportage?'", "'Call me back today, it might sell.'"], 2, 'Nobody likes being told they quit, so this text gets answered.'),
      ] },
      { t: 'The Yes Ladder Is Dead', d: "Stop training yeses; earn a real \"that's right\" instead.", s: 154, qz: [
        Q("You're about to say, 'You want something safe for the family, right?' What instead?", ['Add more tie-downs', 'Ask twice to confirm', "Drop the tie-down and summarize their situation to earn a \"that's right\"", "Ask if they'll buy today"], 2, "Tie-downs train counterfeit yeses. A summary earns a real \"that's right.\""),
        Q("Which response is most likely to earn 'That's right'?", ["'So: a 45-minute commute, the Jeep is eating you alive in gas, and you don't want another seven-year loan.'", "'If I get the best deal you'll buy today, right?'", "'Beautiful day out.'", "'Gas prices are crazy.'"], 0, 'Summing up their world so accurately they feel understood.'),
        Q("The guest says 'You're right,' and reaches for his keys. What does it usually mean?", ["He's ready to sign", 'He feels understood', 'He wants numbers', "He's agreeing just to end the conversation"], 3, "\"You're right\" ends conversations. \"That's right\" opens them."),
      ] },
      { t: 'Kill the "Why"', d: '"Why" puts guests on defense; "what" and "how" get the same answer without the fight.', s: 122, qz: [
        Q("A guest says, 'I'm not trading in my truck today.' Which response follows the lesson?", ["'Why not?'", "'Are you sure? Most people trade in.'", "'Why wouldn't you want to get rid of it?'", "'What would have to be true for trading it in to make sense?'"], 3, '"What" keeps the curiosity and loses the accusation.'),
        Q("You asked 'Why not?' and he crossed his arms. What did he hear?", ['Curiosity about his truck', '"Defend yourself."', 'An offer to lower the price', 'A request for his appraisal'], 1, 'By adulthood, "why" sounds like blame — and accused people defend.'),
        Q("A guest would rather wait until next month. Which question gets the reason?", ["'What's making later feel like the better time?'", "'Why wait when the deal is here today?'", "'You don't really want to wait, do you?'", "'Why do you want to wait?'"], 0, 'Same information as "why," but she explains instead of defends.'),
        Q("A guest keeps arguing out loud why he won't buy today. What does commitment and consistency predict?", ["He's ready to negotiate", "He'll talk himself into buying", 'The more he defends it, the more locked in he gets', 'No effect'], 2, 'Every "why" gets him arguing for his own "no."'),
      ] },
      { t: 'Hand Them the Wheel', d: "Guests fight a process they're pushed through and follow one they chose.", s: 138, qz: [
        Q('A guest arrives for a test drive. Which opening follows the lesson?', ["'How do you want to do today? Some like to drive first, some like to know what their trade's worth first. What works best?'", "'Test drive, then appraisal, then numbers.'", "'Numbers before you drive.'", "'Let's go straight to my desk.'"], 0, 'Same steps — but the guest feels like the boss.'),
        Q('A guest who felt rushed suddenly has to go. What force is that?', ['Reciprocity', 'Scarcity', 'Reactance', 'Consistency'], 2, 'When people feel their freedom is taken, they fight to get it back — and walk.'),
        Q("You're about to present numbers. Which approach fits?", ['One take-it-or-leave-it number', "'Lowest payment, or the shortest term?'", 'Wait for them to ask', 'Tell them which payment to take'], 1, 'Two good options, their pick.'),
      ] },
      { t: "Don't Be the Other Guy", d: 'If you sound like every salesperson, you get shopped on price; stand out on purpose.', s: 133, qz: [
        Q("He tows a boat every weekend, but this vehicle isn't built for it. What do you do?", ["Sell it anyway", "Tell him honestly it isn't his vehicle, and show him the one that is", 'Steer away from towing', 'Discount it'], 1, 'Telling the truth when it costs you is the fastest way to stop sounding like the other guy.'),
        Q("You're about to say something that sounds like every salesperson. What does the lesson suggest?", ['Call out the cliché first, and make it funny', 'Say it faster', 'Skip to price', 'Have your manager say it'], 0, '"I\'m about to sound like every salesperson you\'ve ever met…"'),
        Q('A guest asks what her trade is worth. Which response separates you?', ['Give a wide range', "You'll know once she commits", 'Show her real KBB and CarMax offers on her trade', 'Trade values are always low'], 2, 'Real offers, not a range — a straight answer instead of a runaround.'),
      ] },
      { t: 'Name the Feeling', d: "Naming a guest's emotion out loud calms it down and gets you the real story.", s: 127, qz: [
        Q("He sees his trade number: 'That's insulting. CarMax would give me way more.' Best first response?", ["'Well, actually, the market…'", "'Let me talk to my manager.'", "'It sounds like that number feels disrespectful, especially for a truck you've taken care of.'", "'I hear that you're upset.'"], 2, 'Labeling the feeling quiets the alarm. Arguing pours gas on the fire.'),
        Q("You've just labeled a guest's frustration. What next?", ['Explain the appraisal process', 'Repeat the label', "Ask 'Why do you feel that way?'", 'Stop talking and let it land'], 3, 'Let it land. Most of the time the heat drops and you get the real story.'),
        Q('Which label follows the rule?', ["'I hear that you're upset.'", "'It sounds like you've been burned by a dealership before.'", "'I think you're frustrated.'", "'I understand how you feel.'"], 1, 'Never start with "I." "It sounds like…" keeps the focus on them.'),
        Q('A guest walks in braced for a fight. Which line is an accusation audit?', ["'It probably feels like I'm about to give you the runaround.'", "'Don't worry, we're not like other dealerships.'", "'Let's keep this positive.'", "'Why are you so nervous?'"], 0, 'Say the fear first, and it loses its power.'),
      ] },
      { t: 'FOMO, Favors and the Truth', d: 'Real scarcity, giving first, and elicitation moves that get the real numbers.', s: 174, qz: [
        Q('Which scarcity line follows the lesson?', ["'Prices go up tomorrow,' when they don't", "'This is the last Telluride in this color on the ground, and two other people drove it this week,' when it's true", "'Someone else is about to buy it'", "'This deal ends in ten minutes'"], 1, 'Real scarcity is real inventory, a real deadline or a real rate change.'),
        Q("You want the guest's real payment number. Which bracketing question fits?", ["'What's your budget?'", "'You can do $600 a month, right?'", "'Most people in your spot land between $400 and $550 a month. Where are you?'", "'Why won't you tell me?'"], 2, "Give a realistic range and let them place themselves."),
        Q('You want to know if he still owes on his Jeep. Which move?', ["'You've probably got the Jeep paid off by now.'", "'How much do you still owe?'", "'Why didn't you bring your payoff?'", "'You owe on it, don't you?'"], 0, "The wrong guess: people can't resist correcting a mistake."),
      ] },
    ],
  },
  {
    slug: 'ffb', name: 'Feature. Function. Benefit.', short: 'F·F·B',
    tagline: 'Price shows up when value doesn\'t. Make every feature land in this guest\'s life.',
    tags: ['price', 'walkaround', 'value', 'objections', 'city care'], level: 'Core', reel: 'ffb',
    art: 'linear-gradient(135deg,#1b1550,#4a2a8f 55%,#8f6a1f)', glyph: 'spark',
    lessons: [
      { t: "Price Shows Up When Value Doesn't", d: 'Price objections are built in the walkaround. Finish every feature with what it means for this guest.', s: 130, qz: [
        Q("40 minutes of features later, he sees the payment: 'That's a lot.' When was that objection built?", ['At the desk', 'The night before', "On the lot, when the walkaround never said what features meant for him", 'When the desk worked numbers'], 2, 'Price is always the problem when value is absent.'),
        Q('Showing Lane Following Assist to a guest who drives to Jacksonville to see his kids — which line is the benefit?', ["'You drive to Jacksonville every other weekend. This is a second set of eyes on I-95 when you're worn out.'", "'This trim has Lane Following Assist.'", "'A camera reads the lane markings.'", "'It's standard.'"], 0, 'The benefit is what it does for this guest, in his life, in his words.'),
        Q("'The more features I show, the more value they see.' What did the research find?", ['Features matter most in big purchases', 'Buyers ignore features they read online', 'Features and benefits work the same', 'The more features piled on, the more price-sensitive the buyer became'], 3, 'Features alone build the price objection you fight at the desk.'),
      ] },
      { t: 'The Curse of Knowing the Car', d: 'You know the benefits so well you stop saying them. The "so what?" chain puts them back.', s: 119, qz: [
        Q("You name Highway Driving Assist, explain the function and move on. Why isn't it landing?", ["He wasn't paying attention", 'The benefit feels obvious to you, so you never said it out loud', 'Too technical', "You didn't show it on the drive"], 1, 'The curse of knowledge: the benefit never left your head.'),
        Q("What happened in Elizabeth Newton's tapping study?", ['Listeners named most songs', 'Tappers expected struggle and were right', 'Slower tapping helped', 'Tappers predicted 50% success. Listeners got 3 out of 120'], 3, 'Tappers heard the melody in their heads. Listeners heard knocking.'),
        Q('A guest nods politely at your explanation. Next move?', ["Ask \"so what?\" for him, and keep going until it lands in his life", 'Move on', 'Repeat the function slowly', 'Ask if he has questions'], 0, 'The guest is too polite to say it, so you say it for them.'),
      ] },
      { t: 'Their Story First', d: "You can't tailor a benefit to a stranger. Get where, who and fix in their own words.", s: 120, qz: [
        Q("Before asking a single question, the rep starts: 'So this is the Sportage…' What happens?", ['He shows her everything, and she remembers almost nothing', 'She appreciates the speed', 'She asks price', 'She trusts him more'], 0, 'Without discovery, nothing he shows her has anywhere to land.'),
        Q('Which three things do you get in the guest\'s own words before the walkaround?', ['Budget, trade, credit', 'Color, trim, timeline', 'Where the car is going, who rides with them, what they want fixed', 'Last dealer, salesperson, price'], 2, 'Where, who and fix. Those words are your benefits.'),
        Q('Her daughter falls asleep in the back on the ride home. Which line uses the self-reference effect?', ["'It has Rear Occupant Alert.'", "'You told me she falls asleep back there; this reminds you to check the back seat before you walk away.'", "'It's one of our most popular features.'", "'Great for families.'"], 1, 'People remember information tied to themselves.'),
      ] },
      { t: 'Paint the Picture', d: 'One feature done right: Lane Following Assist as Feature, Function and an honest benefit built from the guest\'s words.', s: 156, qz: [
        Q("Danielle drives to Georgia with her daughter after long shifts. Which benefit line for LFA follows the lesson?", ["'It drives for you.'", "'One of the best systems on the market.'", "'A camera reads the lane markings.'", "'You make that drive to Georgia after a long shift. Think of this as a second set of eyes — your hands stay on the wheel.'"], 3, "Built from her words, and honest: it helps keep her centered; it doesn't drive for her."),
        Q("'So it basically drives itself on the highway?' What do you tell him?", ["'Pretty much!'", "'No. It helps keep you centered, but it doesn't drive for you. Your hands stay on the wheel.'", "'Yes.'", "'Ask service.'"], 1, 'Overselling safety is a liability, and the truth builds trust.'),
        Q("What did Damasio's patient Elliot show about decisions?", ['Smart people decide faster', 'Emotions get in the way', 'Without feeling, even an intelligent person struggles to decide', 'Logic alone is best'], 2, 'Functions talk to logic; benefits talk to feeling — and feeling decides.'),
      ] },
      { t: 'What Nobody on the Floor Admits', d: 'Two myths, two fears and one hard truth about the walkaround, checked against the research.', s: 147, qz: [
        Q("A guest has every spec screenshotted. A teammate says skip the walkaround. What does the lesson say?", ['Agree', 'Go straight to numbers', 'Do the walkaround and connect the specs to his life', 'Repeat the specs'], 2, 'They know the specs; connect them to their life.'),
        Q('You have ten great Telluride features. Better walkaround?', ['Show all ten', 'Show ten, then discount', 'Show what they read online', 'Show three features tied to what the guest told you'], 3, 'Three benefits they\'ll remember beat ten they won\'t.'),
        Q("Nervous to ask about family and commute? What did Tamir and Mitchell find?", ['Talking about ourselves is rewarding — people even gave up money to do it', 'Guests only want car talk', 'Personal questions lower trust', 'People only share with friends'], 0, 'About 40% of what people say is about themselves.'),
      ] },
      { t: 'City Care, the Same Way', d: 'Feature, Function, Benefit for the optional City Care package: three items tied to what the guest told you.', s: 200, qz: [
        Q("A rep mumbles, 'There's this City Care thing… most people don't do it.' What happens?", ['The guest buys it', "The guest mirrors the rep's doubt", 'Nothing', 'They ask for a discount'], 1, 'People mirror the expressions and voice in front of them, and their feelings follow.'),
        Q('How do you present City Care?', ["Say it's optional, say the price and make it their choice", 'Build it into the payment', 'Present all fifteen items', 'Wait for them'], 0, 'Optional means optional — and telling people they\'re free to say no makes yes more likely.'),
        Q("Marcus's Telluride will sit outside in the Florida sun every day. Which item fits?", ['Key Replacement', 'Nitrogen Tire Service', 'Digital Fraud Protection', "Exterior Paint Protection: 'This keeps the paint looking like the day you drove it home.'"], 3, 'Pick the items that match what the guest told you.'),
      ] },
    ],
  },
  {
    slug: 'drive-wise', name: 'Drive Wise Decoded', short: 'Drive Wise',
    tagline: 'Green, Blue, Gold. 23 features, five senses, four laws — then get certified.',
    tags: ['adas', 'delivery', 'product', 'certification', 'new'], level: 'Certification', reel: 'drivewise',
    art: 'linear-gradient(135deg,#0b3a2a,#0f2a5c 55%,#5c4a12)', glyph: 'radar',
    lessons: [
      { t: 'Learn the Colors. Learn the Codes.', d: 'The Green / Blue / Gold tiers, the 23-feature staircase, the four laws and the acronym decoder.', s: 157, qz: [
        Q('Which color means a feature is standard on every 2026–27 Kia?', ['Gold', 'It depends on the model', 'Blue', 'Green'], 3, 'Green = Guaranteed. Blue is most trims; Gold is upper trims.'),
        Q('By Law 02, a feature with "Monitor" in its name gives the guest…', ['Automatic braking', 'A chime and a mirror light', 'A steering nudge', 'A live camera picture on a screen'], 3, 'Monitor means a camera: Rear View, Surround View, Blind-Spot View.'),
        Q('How many Drive Wise features are on the staircase?', ['19', '23', '7', '30'], 1, '7 Green + 6 Blue + 10 Gold = 23.'),
      ] },
      { t: 'Meet the Five Senses', d: 'The Eye, the Bat, the Ears, the Whiskers and the Drone — and the delivery tip that prevents service calls.', s: 101, qz: [
        Q('"The Eye" is which sensor?', ['The front view camera at the top of the windshield', 'The ultrasonic bumper sensors', 'The mirror cameras', 'The front radar'], 0, 'The Eye reads lane lines, vehicles, pedestrians, cyclists and headlights.'),
        Q('Smart Cruise holds its following gap mainly with…', ['The Drone', 'The Ears', 'The Whiskers', 'The Bat — front radar'], 3, 'The front radar measures distance and closing speed.'),
        Q('"The Whiskers" power which features?', ['Lane Following Assist', 'Blind-spot warning', 'Parking Distance Warning and the reverse parking brake', 'High Beam Assist'], 2, 'Short-range ultrasonic detection for parking.'),
        Q("Which of these do Kia's manuals warn against?", ['Lowering warning volume', 'A license-plate frame or bumper guard near the front radar', 'Hand-washing', 'AUTO headlights'], 1, 'Also: windshield stickers near the camera and pressure-washing sensors.'),
      ] },
      { t: 'Green: The Foundation', d: 'The seven features standard on every Kia: FCA, LKA, LFA, DAW, HBA, ROA and RVM.', s: 169, qz: [
        Q("Lane Following Assist's code term is…", ['Train Tracks', 'The Shadow', 'The Guardian', 'Bowling Bumpers'], 0, 'LFA keeps you centered continuously — Train Tracks.'),
        Q('"Polite Brights" is the code term for…', ['Blind-Spot View Monitor', 'Driver Attention Warning', 'High Beam Assist', 'Rear View Monitor'], 2, 'HBA dims automatically for other drivers.'),
        Q('When ROA stage two detects movement after locking, the horn sounds for about…', ['60 seconds, nonstop', '25 seconds, up to 8 times', '5 seconds, once', 'Until the battery dies'], 1, 'Plus a Kia Connect text on equipped vehicles.'),
        Q('Green-tier FCA watches the road ahead for…', ['Vehicles, pedestrians and cyclists', 'Only blind-spot traffic', 'Only vehicles', 'Only objects when reversing'], 0, 'The Guardian sees, warns, then brakes.'),
      ] },
      { t: 'Blue: Baseline-Plus', d: 'Six features standard on most trims — and the entry-trim exceptions.', s: 155, qz: [
        Q('Which entry trim has NO blind-spot system?', ['Sportage EX', 'EV6 Light', '2027 Telluride', 'K4 LX'], 3, 'Also: 2026 Seltos LX has none; Sportage LX makes it optional.'),
        Q('Smart Cruise Control offers how many following-distance levels?', ['4', '6', '2', '3'], 0, 'Cycle them with the Distance button.'),
        Q('RCCA watches for…', ['Pedestrians ahead', 'Blind-spot cars at speed', 'Objects directly behind', 'Cross traffic from left and right while reversing'], 3, 'Directly behind is PCA-R (Gold).'),
      ] },
      { t: 'Gold: The Highway Suite', d: 'How the Gold highway features stack: SCC → NSCC-C → HDA → HDA 2, plus ISLA.', s: 107, qz: [
        Q('Correct stacking order of the highway suite?', ['NSCC-C → SCC → HDA 2 → HDA', 'SCC → NSCC-C → HDA → HDA 2', 'SCC → HDA 2 → HDA → NSCC-C', 'HDA → SCC → HDA 2 → NSCC-C'], 1, 'Each step adds one capability to the one before it.'),
        Q('NSCC-C slows the car before a curve using…', ['Rear corner radars', 'Ultrasonic sensors', 'Steering input', 'Navigation map data'], 3, 'Road Reader = Shadow + a map.'),
        Q('ISLA can…', ['Brake for cross traffic', 'Park remotely', 'Change lanes', 'Warn you or adjust cruise speed based on speed limits'], 3, 'The Sign Reader, with an offset you choose.'),
      ] },
      { t: 'Gold: Eyes, Valet & a Bigger Shield', d: 'BVM, SVM, PCA-R, RSPA 2, the FCA 2 functions and SEA.', s: 119, qz: [
        Q('"Turn-Signal TV" is…', ['Surround View Monitor', 'Blind-Spot View Monitor (BVM)', 'Blind-Spot Collision Warning', 'Rear View Monitor'], 1, 'Signal = live blind-spot video in the cluster.'),
        Q('RCCA looks sideways. PCA-R looks…', ['Straight ahead', 'Across intersections', 'Into the blind spot', 'Straight back'], 3, 'PCA-R brakes for objects or pedestrians directly behind.'),
        Q('Which Guardian 2.0 function adds steering when you swerve?', ['Evasive Steering Assist', 'Direct Oncoming', 'Lane Following Assist', 'Junction Crossing'], 0, 'Junction Crossing and Direct Oncoming are braking functions.'),
      ] },
      { t: 'Find It: The Ladder, the Screen & the Cockpit', d: 'The trim ladder, matching needs to tiers, the Driver Assistance menu, the cockpit controls and the four delivery complaints.', s: 161, qz: [
        Q('Nearly every Drive Wise setting lives behind which path?', ['Setup › Display › Cluster', 'Setup › Device Connections › Safety', 'Home › Apps › Drive Wise', 'Setup › Vehicle › Driver Assistance'], 3, 'Driving Convenience, Driving Safety, DAW, Speed Limit, Parking Safety, Warning Volume.'),
        Q('The High Beam Assist setting is found under…', ['Lights', 'Driving Safety', 'Convenience', 'Parking Safety'], 0, 'Rear Occupant Alert is under Convenience.'),
        Q('A guest says "the wheel keeps tugging me." Best first fix?', ['Lane Safety › Warning Only', 'Parking Safety button', 'Forward Safety › Off', 'Turn off Smart Cruise'], 0, 'Coach Warning Only before Off — the protection stays.'),
      ] },
    ],
  },
];

// Course Matchmaker: what's happening on the floor → tags it calls for.
export const SITUATIONS = [
  { id: 'price', label: 'Guests stall on price', tags: ['price', 'value', 'objections'] },
  { id: 'new', label: "I'm new to the floor", tags: ['new', 'process', 'discovery'] },
  { id: 'open', label: "Guests won't open up", tags: ['rapport', 'psychology', 'discovery'] },
  { id: 'adas', label: 'ADAS questions at delivery', tags: ['adas', 'delivery', 'product'] },
  { id: 'trade', label: 'Trade-ins get heated', tags: ['trade', 'objections', 'psychology'] },
  { id: 'close', label: "Deals die at 'I'll think about it'", tags: ['closing', 'psychology', 'objections'] },
  { id: 'deliver', label: 'Win the delivery & the survey', tags: ['delivery', 'walkaround', 'contest'] },
  { id: 'cert', label: 'Get certified', tags: ['certification', 'adas'] },
];

export const COACH_MODES = [
  { id: 'objection', label: 'Objection', sub: 'The read, the words, the close' },
  { id: 'roleplay', label: 'Role-play', sub: 'Realistic customers, graded on 100 points' },
  { id: 'deal', label: 'Deal strategy', sub: 'The math, the levers, the T.O. plan' },
  { id: 'walk', label: 'Walkaround', sub: 'Feature → Function → Benefit for this guest' },
  { id: 'follow', label: 'Follow-up', sub: 'Texts, calls and emails that get replies' },
  { id: 'coachme', label: 'Coach me', sub: 'Review a conversation like game film' },
];

export const PERSONAS = [
  { name: 'Danielle', summary: 'Dental assistant, first car on her own. Drives to Georgia with her daughter after long shifts.', mood: 'Warm' },
  { name: 'Mike', summary: 'Engineer with a CarMax offer and another dealer\'s quote in his pocket.', mood: 'Realistic' },
  { name: 'Marcus', summary: '84-month loan on a Jeep, a $689 payment, and gas is eating him alive.', mood: 'Realistic' },
  { name: 'Priya', summary: 'Mom of three. "My husband and I make the decision together."', mood: 'Tough' },
  { name: 'Jason', summary: 'Emailed four dealers. Walked in with a screenshot of every quote.', mood: 'Tough' },
];

export const SCENARIOS = ['Meet & greet', 'Guest sheet', 'Walkaround', 'After the demo drive', 'Trade walk', 'First pencil', 'Phone call', 'Be-back call', 'Full sale'];

// Word tracks: straight from the lessons' correct answers.
export const TRACKS = [
  { cat: 'Greeting', t: 'Would it be a terrible idea to take a quick look at the Sportage while you\'re here?', from: 'No Is the New Yes' },
  { cat: 'Greeting', t: 'How do you want to do today? Some people like to drive first, some like to know what their trade\'s worth first. What works best for you?', from: 'Hand Them the Wheel' },
  { cat: 'Guest sheet', t: 'You don\'t have to give me your full address — totally understand. Just to give me an idea, do you know your zip code?', from: 'Front of the Guest Sheet' },
  { cat: 'Guest sheet', t: 'Last time you checked, do you recall what your score was?', from: 'Front of the Guest Sheet' },
  { cat: 'Discovery', t: 'What are some features you would like to have that are not a deal breaker if you don\'t have it?', from: 'The Back: Discovery Before Selection' },
  { cat: 'Discovery', t: 'What are your absolute must-haves — your non-negotiables in your next vehicle?', from: 'The Back: Discovery Before Selection' },
  { cat: 'Discovery', t: 'Tell me, what have you done a lot of your research on before coming here?', from: 'Pt. 2 Guest Sheet / Fact Finding' },
  { cat: 'Trade walk', t: 'What would it take to make it a 10?', from: 'The Back: Discovery Before Selection' },
  { cat: 'Trade walk', t: 'What made you decide that right now was the perfect time for you and your family?', from: 'The Appraisal Form' },
  { cat: 'Trade walk', t: 'Has this vehicle ever been in an accident that you know of?', from: 'The Appraisal Form' },
  { cat: 'Objections', t: 'It sounds like that number feels disrespectful, especially for a truck you\'ve taken care of.', from: 'Name the Feeling' },
  { cat: 'Objections', t: 'It probably feels like I\'m about to give you the runaround.', from: 'Name the Feeling' },
  { cat: 'Objections', t: 'What would have to be true for trading it in to make sense?', from: 'Kill the "Why"' },
  { cat: 'Objections', t: 'What\'s making later feel like the better time?', from: 'Kill the "Why"' },
  { cat: 'Numbers', t: 'Would you be against sitting down for five minutes so you leave with real numbers?', from: 'No Is the New Yes' },
  { cat: 'Numbers', t: 'Do you want to see it with the lowest payment, or the shortest term?', from: 'Hand Them the Wheel' },
  { cat: 'Numbers', t: 'Most people in your spot land somewhere between $400 and $550 a month. Where are you?', from: 'FOMO, Favors and the Truth' },
  { cat: 'Walkaround', t: 'You told me you make that drive to Georgia after a long shift. Think of this as a second set of eyes, and your hands stay on the wheel.', from: 'Paint the Picture' },
  { cat: 'Walkaround', t: 'That\'s not a step forward, it\'s a step above.', from: '2025 National Skills That Inspire Delivery' },
  { cat: 'Follow-up', t: 'Have you given up on getting into a new Sportage?', from: 'No Is the New Yes' },
];

export const DRIVE_WISE = {
  green: { color: '#2ee68c', label: 'Green', sub: 'Guaranteed — standard on every Kia', feats: [['FCA', 'Forward Collision-Avoidance Assist', 'The Guardian'], ['LKA', 'Lane Keeping Assist', ''], ['LFA', 'Lane Following Assist', 'Train Tracks'], ['DAW', 'Driver Attention Warning', ''], ['HBA', 'High Beam Assist', 'Polite Brights'], ['ROA', 'Rear Occupant Alert', ''], ['RVM', 'Rear View Monitor', '']] },
  blue: { color: '#4f8dff', label: 'Blue', sub: 'Baseline-plus — most trims', feats: [['BCW/BCA', 'Blind-Spot Collision Warning / Avoidance', ''], ['RCCA', 'Rear Cross-Traffic Collision-Avoidance', ''], ['SEW', 'Safe Exit Warning', ''], ['SCC', 'Smart Cruise Control', 'The Shadow'], ['FCA-JT', 'FCA Junction Turning', ''], ['PDW', 'Parking Distance Warning', '']] },
  gold: { color: '#f3c46b', label: 'Gold', sub: 'Upper trims — the highway suite & more', feats: [['NSCC-C', 'Nav-based Smart Cruise (Curves)', 'Road Reader'], ['HDA', 'Highway Driving Assist', ''], ['HDA 2', 'Highway Driving Assist 2', ''], ['ISLA', 'Intelligent Speed Limit Assist', 'The Sign Reader'], ['BVM', 'Blind-Spot View Monitor', 'Turn-Signal TV'], ['SVM', 'Surround View Monitor', ''], ['PCA-R', 'Parking Collision-Avoidance (Reverse)', ''], ['RSPA 2', 'Remote Smart Parking Assist 2', ''], ['FCA 2', 'FCA 2 (Junction Crossing, Direct Oncoming, Evasive Steering)', 'Guardian 2.0'], ['SEA', 'Safe Exit Assist', '']] },
};

export const SENSES = [
  { id: 'eye', name: 'The Eye', what: 'Front view camera at the top of the windshield', does: 'Reads lane lines, vehicles, pedestrians, cyclists and headlights.', color: '#5fe3ff' },
  { id: 'bat', name: 'The Bat', what: 'Front radar behind the grille', does: 'Measures distance and closing speed — Smart Cruise and FCA.', color: '#2ee68c' },
  { id: 'ears', name: 'The Ears', what: 'Rear corner radars', does: 'Blind-spot and rear cross-traffic.', color: '#4f8dff' },
  { id: 'whiskers', name: 'The Whiskers', what: 'Ultrasonic bumper sensors', does: 'Parking Distance Warning and the reverse parking brake.', color: '#f3c46b' },
  { id: 'drone', name: 'The Drone', what: 'Surround view cameras', does: 'A bird\'s-eye view of the whole car.', color: '#b49cff' },
];

// Deal Match settings mirror the live app's site settings.
export const DEAL = { apr: { Excellent: 7.99, Good: 9.99, Fair: 11.99, Challenged: 14.99 }, tax: 7, cityCare: 2995 };

// Sample inventory for the Deal Match demo (prices are illustrative).
export const INVENTORY = [
  { model: 'K4', trim: 'LXS', price: 23690, seats: 5, body: 'Sedan', mpg: 34, tier: 'Blue', tags: ['commute', 'first car', 'budget', 'mpg'] },
  { model: 'Seltos', trim: 'S', price: 26890, seats: 5, body: 'Compact SUV', mpg: 29, tier: 'Blue', tags: ['commute', 'awd', 'budget', 'city'] },
  { model: 'Sportage', trim: 'EX', price: 32590, seats: 5, body: 'SUV', mpg: 28, tier: 'Blue', tags: ['family', 'cargo', 'tech', 'awd'] },
  { model: 'Sportage Hybrid', trim: 'EX', price: 34990, seats: 5, body: 'SUV', mpg: 42, tier: 'Blue', tags: ['mpg', 'family', 'commute', 'tech'] },
  { model: 'Sorento', trim: 'S', price: 36390, seats: 7, body: 'Midsize SUV', mpg: 26, tier: 'Blue', tags: ['family', 'third row', 'towing', 'cargo'] },
  { model: 'Telluride', trim: 'SX', price: 47990, seats: 7, body: 'Large SUV', mpg: 23, tier: 'Gold', tags: ['family', 'third row', 'luxury', 'towing', 'road trips', 'tech'] },
  { model: 'Carnival', trim: 'EX', price: 41390, seats: 8, body: 'MPV', mpg: 22, tier: 'Blue', tags: ['family', 'third row', 'cargo', 'road trips'] },
  { model: 'EV9', trim: 'Wind', price: 59900, seats: 7, body: 'Electric SUV', mpg: 0, tier: 'Gold', tags: ['electric', 'tech', 'third row', 'luxury'] },
];

export const NEEDS = ['family', 'third row', 'commute', 'mpg', 'tech', 'cargo', 'towing', 'road trips', 'luxury', 'electric', 'first car', 'awd'];

export const TEAM = [
  { name: 'A. Rivera', role: 'Product Specialist', done: 26, checks: 9, avg: 94 },
  { name: 'J. Thompson', role: 'Sales Consultant', done: 19, checks: 7, avg: 88 },
  { name: 'K. Nguyen', role: 'Sales Consultant', done: 14, checks: 5, avg: 91 },
  { name: 'D. Brooks', role: 'Sales Consultant', done: 9, checks: 4, avg: 79 },
  { name: 'S. Patel', role: 'New Hire', done: 5, checks: 3, avg: 84 },
  { name: 'M. Ortiz', role: 'New Hire', done: 2, checks: 1, avg: 72 },
];

export const DOCS = [
  { t: 'Guest Sheet (front & back)', d: 'Every highlighted field from the Guest Sheet course.', k: 'Form' },
  { t: 'Appraisal Form', d: 'Exact mileage, why now, VIN, accidents "that you know of".', k: 'Form' },
  { t: 'Drive Wise Certification', d: '62 points + 3 bonus. 56+ certified.', k: 'Exam' },
  { t: 'Objection Coach scripts', d: 'The read, the words and the close for the top objections.', k: 'Scripts' },
  { t: 'The seven-step process', d: 'Forms → front → back → select → trade → appraisal → desk.', k: 'Checklist' },
  { t: 'City Care talk track', d: 'Optional, the price out loud, their choice.', k: 'Scripts' },
];

export const GLYPHS = {
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  car: '<path d="M3 16v-3l2-5h14l2 5v3"/><path d="M3 16h18M6.5 16v2M17.5 16v2"/><circle cx="7.5" cy="13" r="1"/><circle cx="16.5" cy="13" r="1"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1Z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M19 5l-3.5 3.5M8.5 15.5 5 19"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/><circle cx="12" cy="12" r="1.5"/>',
};

// helpers
export const lessonId = (c, i) => `${c.slug}-${i + 1}`;
export const allLessons = () => COURSES.flatMap((c) => c.lessons.map((l, i) => ({ ...l, i, c, id: lessonId(c, i) })));
export const fmt = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `0:${String(s).padStart(2, '0')}`);
export const mins = (s) => Math.max(1, Math.round(s / 60));
