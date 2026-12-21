import json, itertools, random
random.seed(1214)

RICE = '1731961410723091240'
CICA = '1732810451653464872'
REF = {
    'cica_three': 'bd5ad143-a6ab-4d0f-9a35-a9be34a3bc75',
    'cica_tube': 'ff120941-98bb-4d7d-a93a-6aabc94c2208',
    'rice_bottles': '2711861c-0891-41f6-b83d-0a23a21f7e6e',
    'rice_box': 'b36805a8-dc5b-4abb-a8e8-6a69ec64bc02',
    'woman': '682d8b77-4655-49cf-89f5-4de6e8afd22d',
}
PROD = {
    RICE: dict(name='mixsoon Black & White Rice Peeling Ampoule Duo',
               look='two mixsoon RICE peeling ampoule glass dropper bottles exactly as in the reference: one dark black bottle "RICE Gently exfoliate with Black Rice" and one clear milky-white bottle "RICE Gently exfoliate with White Rice", white labels, black text, dropper caps, plus their white mixsoon boxes',
               refs=['rice_bottles', 'rice_box'],
               tags=['#ricepeeling', '#kbeauty', '#mixsoon', '#exfoliation', '#tiktokshop']),
    CICA: dict(name='mixsoon Cica Hyal Deep Soothing Cream 3-Pack',
               look='three identical mixsoon "Cica Hyal Deep Soothing Cream" squeeze tubes exactly as in the reference: white tube body with pastel mint-green top band and mint-green screw cap, vertical "mixsoon" logo, green text',
               refs=['cica_three', 'cica_tube'],
               tags=['#cicacream', '#kbeauty', '#mixsoon', '#sensitiveskin', '#tiktokshop']),
}
# product facts (mixsoon.us): rice = black rice seed water, black rice extract, soybean seed water / rice seed water, rice ferment filtrate, vegan.
# cica = centella asiatica extract, 11 types of hyaluronic acid, bouncy gel texture, dewy non-sticky finish, 50ml.

COMMENTERS = ['jess', 'mia', 'kayla', 'sam', 'nina', 'tori', 'lauren', 'bri', 'ally', 'em', 'dana', 'rae']

V = {}  # (fmt, pid) -> list of variants: dict(hook, comment?, lines, scene, teaser)
V[(1, RICE)] = [
    dict(comment="what's actually in the rice set?", lines=["Opening it to show you.", "Black one and white one.", "Black rice extract in this one.", "Rice ferment filtrate in this one."], teaser='Black rice extract in one, rice ferment filtrate in the other.'),
    dict(comment="is it one bottle or two?", lines=["Let me open it.", "It's two bottles.", "Black rice and white rice.", "Both are vegan."], teaser='Two bottles, both vegan.'),
    dict(comment="what does the duo come in?", lines=["Just got it.", "Two boxes inside.", "Black rice, white rice.", "Dropper on each one."], teaser='Two boxes, dropper on each.'),
    dict(comment="which one is the black rice?", lines=["Opening it now.", "Dark bottle is black rice.", "Light one is white rice.", "Soybean seed water in the black one."], teaser='Dark bottle is black rice, light one is white rice.'),
    dict(comment="how big are the bottles?", lines=["Here, look.", "Two full size bottles.", "One hundred mils each.", "Black and white."], teaser='Two full size bottles.'),
]
V[(1, CICA)] = [
    dict(comment="what's in the cica cream?", lines=["Opening it to show you.", "Three tubes.", "Centella asiatica extract.", "And hyaluronic acid."], teaser='Centella asiatica extract and hyaluronic acid.'),
    dict(comment="is it really three tubes?", lines=["Let me open it.", "One, two, three.", "Same cream in each.", "Fifty mils each."], teaser='Three tubes, same cream.'),
    dict(comment="what's the texture like?", lines=["Just opened it.", "Three tubes in here.", "It's a bouncy gel cream.", "Dewy, not sticky."], teaser='Bouncy gel cream, dewy finish.'),
    dict(comment="why three of the same?", lines=["Opening it now.", "Three tubes.", "One for home.", "One for work, one for my bag."], teaser='One for home, one for work, one for the bag.'),
    dict(comment="how many hyaluronic acids?", lines=["Here's the set.", "Three tubes.", "Eleven types of hyaluronic acid.", "Plus centella."], teaser='Eleven types of hyaluronic acid.'),
]
V[(2, RICE)] = [
    dict(hook='Same duo, three spots', lines=["Bathroom counter.", "Vanity.", "Nightstand.", "Same rice duo."], teaser='Black rice and white rice.'),
    dict(hook='Where my rice duo lives', lines=["Sink side.", "Shelf.", "Window ledge.", "Two bottles, always out."], teaser='Two bottles, black and white.'),
    dict(hook='The rice duo, everywhere', lines=["By the sink.", "On the shelf.", "Next to my bed.", "Black and white."], teaser='Vegan, both bottles.'),
    dict(hook='Two bottles, three places', lines=["Counter.", "Dresser.", "Desk.", "Rice seed water in both."], teaser='Rice seed water in both.'),
    dict(hook='Rice duo tour', lines=["Morning spot.", "Shelf spot.", "Night spot.", "Same duo."], teaser='Black rice, white rice.'),
]
V[(2, CICA)] = [
    dict(hook='One tube for every room', lines=["Bathroom.", "Desk.", "Car.", "Three tubes, three spots."], teaser='Three tubes, three spots.'),
    dict(hook='Where my cica lives', lines=["Sink.", "Nightstand.", "Work bag.", "Same cream."], teaser='Same cream, three places.'),
    dict(hook='Three tubes, three places', lines=["Counter.", "Bedside.", "Office desk.", "That's why it's a three pack."], teaser="That's the three pack."),
    dict(hook='Cica, everywhere', lines=["Bathroom shelf.", "Gym bag.", "Kitchen counter.", "Bouncy gel cream."], teaser='Bouncy gel cream.'),
    dict(hook='Same cream, new spot', lines=["Here.", "Here.", "And here.", "Fifty mils each."], teaser='Fifty mils each.'),
]
V[(3, RICE)] = [
    dict(hook='Black or white?', lines=["Black rice.", "White rice.", "I keep both.", "Both are vegan."], teaser='Both are vegan.'),
    dict(hook='The rice duo', lines=["This one's black rice.", "This one's white rice.", "Rice seed water in both.", "Two droppers."], teaser='Rice seed water in both.'),
    dict(hook='Left or right?', lines=["Left is black rice.", "Right is white rice.", "Same routine.", "Two bottles."], teaser='Black rice left, white rice right.'),
    dict(hook='Two bottles, one set', lines=["Black.", "White.", "Soybean seed water in the black.", "Rice ferment filtrate in the white."], teaser='Soybean seed water in the black one.'),
    dict(hook='Holding the duo', lines=["Black rice peeling ampoule.", "White rice peeling ampoule.", "That's the set.", "Gentle, both of them."], teaser='Black rice and white rice.'),
]
V[(3, CICA)] = [
    dict(hook='Two of the three', lines=["One here.", "One here.", "Third one's at home.", "Same cica cream."], teaser='Third one stays home.'),
    dict(hook='Cica, times two', lines=["Cica hyal cream.", "Two in my hands.", "Centella inside.", "Bouncy gel."], teaser='Centella inside.'),
    dict(hook='The mint tubes', lines=["These two.", "Cica hyal deep soothing cream.", "Hyaluronic acid.", "Dewy finish."], teaser='Dewy, non-sticky finish.'),
    dict(hook='Which hand?', lines=["Left.", "Right.", "Same cream.", "It comes in three."], teaser='It comes in three.'),
    dict(hook='Holding the cica', lines=["Two tubes.", "Fifty mils each.", "Gel cream.", "Not sticky."], teaser='Fifty mils each.'),
]
V[(4, RICE)] = [
    dict(comment="how do you use the rice one?", lines=["After cleansing.", "A few drops.", "Massage it in.", "Then rinse."], teaser='After cleansing, massage, rinse.'),
    dict(comment="do you rinse it off?", lines=["Yes.", "Massage first.", "Then lukewarm water.", "That's it."], teaser='Massage, then lukewarm water.'),
    dict(comment="black or white first?", lines=["I pick one per day.", "Today's black rice.", "Massage, then rinse.", "Simple."], teaser='One per day.'),
    dict(comment="is it a scrub?", lines=["No grains.", "It's a liquid ampoule.", "Massage it in.", "Rinse after."], teaser='No grains, liquid ampoule.'),
    dict(comment="how much do you use?", lines=["Just a few drops.", "On clean skin.", "Massage.", "Rinse."], teaser='A few drops on clean skin.'),
]
V[(4, CICA)] = [
    dict(comment="how much do you use?", lines=["Just a small dab.", "Spread it out.", "It's a gel cream.", "Dewy finish."], teaser='Just a small dab.'),
    dict(comment="is it sticky?", lines=["Not sticky.", "Bouncy gel.", "Goes on light.", "Dewy finish."], teaser='Bouncy gel, not sticky.'),
    dict(comment="when do you put it on?", lines=["Last step.", "After my toner.", "Small amount.", "Done."], teaser='Last step of my routine.'),
    dict(comment="what's in it?", lines=["Centella asiatica extract.", "Eleven types of hyaluronic acid.", "Gel texture.", "That's it."], teaser='Centella and eleven types of hyaluronic acid.'),
    dict(comment="does it feel heavy?", lines=["No.", "It's a gel cream.", "Light layer.", "Dewy."], teaser='Light gel layer.'),
]
V[(5, RICE)] = [
    dict(hook='What the box says', lines=["Front.", "Gently exfoliate with black rice.", "Back.", "Rice seed water, black rice extract."], teaser='Rice seed water, black rice extract.'),
    dict(hook='The rice duo box', lines=["Here's the box.", "Turning it.", "Soybean seed water in the black one.", "Vegan."], teaser='Soybean seed water in the black one.'),
    dict(hook='Read the box with me', lines=["Black rice.", "Turning it around.", "Ingredients on the back.", "One hundred mils."], teaser='One hundred mils.'),
    dict(hook='White rice box', lines=["White rice one.", "Gently exfoliate with white rice.", "Back side.", "Rice ferment filtrate."], teaser='Rice ferment filtrate.'),
    dict(hook='Box check', lines=["Front.", "Side.", "Back.", "Rice duo."], teaser='Black and white rice.'),
]
V[(5, CICA)] = [
    dict(hook='Read the tube with me', lines=["Front.", "Cica hyal deep soothing cream.", "Back.", "Fifty mils."], teaser='Fifty mils.'),
    dict(hook='Tube check', lines=["Turning it.", "Mixsoon.", "Centella inside.", "Three of these."], teaser='Centella inside.'),
    dict(hook='What the tube says', lines=["Front label.", "Turning it.", "Hyaluronic acid.", "Three in the set."], teaser='Three in the set.'),
    dict(hook='Spin the cica', lines=["Mint cap.", "Turning it.", "Ingredients on the back.", "Gel cream."], teaser='Gel cream.'),
    dict(hook='The cica tube', lines=["Here's one.", "Turning it.", "Fifty mils.", "Three pack."], teaser='Three pack.'),
]
V[(6, RICE)] = [
    dict(hook='Back of hand test', lines=["Black rice gel.", "White rice next.", "Massage.", "Rinse."], teaser='Massage, then rinse.'),
    dict(hook='Texture check', lines=["Black one.", "White one.", "No grains.", "Smooth."], teaser='No grains.'),
    dict(hook='Smooth, no grains', lines=["A few drops.", "Spread it.", "Lukewarm water.", "Rinsed."], teaser='Lukewarm water to rinse.'),
    dict(hook='Black vs white texture', lines=["Black rice.", "White rice.", "Both liquid.", "Both vegan."], teaser='Both vegan.'),
    dict(hook='Drop test', lines=["One drop.", "Two drops.", "Spread.", "Rinse off."], teaser='A few drops, then rinse.'),
]
V[(6, CICA)] = [
    dict(hook='Texture check', lines=["Small dab.", "Bouncy gel.", "Spreads fast.", "Dewy."], teaser='Bouncy gel texture.'),
    dict(hook='Back of hand test', lines=["A little.", "Spread it.", "Not sticky.", "Done."], teaser='Not sticky.'),
    dict(hook='Cica texture', lines=["Here it is.", "Gel cream.", "Light layer.", "Dewy finish."], teaser='Dewy, non-sticky finish.'),
    dict(hook='How it spreads', lines=["One squeeze.", "Spread.", "Absorbs quick.", "Gel cream."], teaser='Gel cream.'),
    dict(hook='Gel or cream?', lines=["Both.", "Gel cream.", "Bouncy.", "Not sticky."], teaser='Gel cream, bouncy.'),
]
V[(7, RICE)] = [
    dict(hook='Peeling, but make it gentle', lines=["Peeling.", "But make it gentle.", "Massage.", "Rinse."], teaser='Massage, then rinse.'),
    dict(hook='Rice, but make it skincare', lines=["Rice.", "But make it skincare.", "Black rice.", "White rice."], teaser='Black rice and white rice.'),
    dict(hook='Exfoliating, but make it liquid', lines=["Exfoliating.", "But make it liquid.", "No grains.", "Rinse after."], teaser='No grains.'),
    dict(hook='Smooth, but make it vegan', lines=["Smooth.", "But make it vegan.", "Both bottles.", "Rice seed water."], teaser='Both bottles are vegan.'),
    dict(hook='Two steps, but make it one set', lines=["Two bottles.", "One set.", "Black rice.", "White rice."], teaser='Two bottles, one set.'),
]
V[(7, CICA)] = [
    dict(hook='Cream, but make it gel', lines=["Cream.", "But make it gel.", "Bouncy.", "Dewy."], teaser='Bouncy gel cream.'),
    dict(hook='Hydration, but make it eleven', lines=["Hyaluronic acid.", "But make it eleven types.", "Plus centella.", "Gel cream."], teaser='Eleven types of hyaluronic acid.'),
    dict(hook='Cica, but make it three', lines=["Cica cream.", "But make it three.", "Home, work, bag.", "Same cream."], teaser='Three tubes.'),
    dict(hook='Dewy, but make it not sticky', lines=["Dewy.", "But not sticky.", "Gel cream.", "Light layer."], teaser='Dewy, not sticky.'),
    dict(hook='Moisturizer, but make it mint', lines=["Moisturizer.", "But make it mint.", "Cica hyal.", "Three pack."], teaser='Cica Hyal, three pack.'),
]
V[(8, RICE)] = [
    dict(hook='After cleansing', lines=["Step one, cleanse.", "Step two, rice ampoule.", "Massage.", "Rinse with lukewarm water."], teaser='Cleanse, ampoule, rinse.'),
    dict(hook='Where it goes in my routine', lines=["Cleanser first.", "Then the rice ampoule.", "Massage it in.", "Rinse, then toner."], teaser='After cleanser, before toner.'),
    dict(hook='My rice night', lines=["Wash.", "A few drops.", "Massage.", "Rinse."], teaser='Wash, drops, massage, rinse.'),
    dict(hook='Order of steps', lines=["One, cleanse.", "Two, rice ampoule.", "Three, rinse.", "Four, the rest."], teaser='Rice ampoule after cleansing.'),
    dict(hook='Rice step, explained', lines=["Clean face.", "Black or white rice.", "Massage.", "Lukewarm rinse."], teaser='Massage, lukewarm rinse.'),
]
V[(8, CICA)] = [
    dict(hook='Last step', lines=["Toner.", "Essence.", "Then cica cream.", "Small dab."], teaser='Cica cream goes last.'),
    dict(hook='Where cica goes', lines=["Cleanse.", "Toner.", "Cica hyal cream.", "Done."], teaser='Cleanse, toner, cica.'),
    dict(hook='My order', lines=["Step one, cleanse.", "Step two, toner.", "Step three, cica cream.", "That's it."], teaser='Three steps.'),
    dict(hook='Night routine, short', lines=["Wash.", "Pat dry.", "Cica cream.", "Bed."], teaser='Short routine, cica last.'),
    dict(hook='Morning, simple', lines=["Rinse.", "Toner.", "Cica gel cream.", "Then sunscreen."], teaser='Cica, then sunscreen.'),
]

PLACES = {
    2: [['a white marble bathroom counter by the sink', 'a wooden vanity with a round mirror', 'a nightstand with a warm lamp'],
        ['a sunny window ledge', 'a white floating shelf', 'a cozy wooden desk'],
        ['a kitchen counter', 'a bedroom dresser', 'a car dashboard in daylight']],
}
SETTINGS = ['a bright apartment bathroom with white subway tiles', 'a cozy bedroom with soft daylight', 'a living room with warm string lights in the background',
            'a minimalist bathroom with a round mirror', 'a sunlit kitchen', 'a bedroom vanity with fairy lights']


def scene(fmt, pid, v, k):
    P = PROD[pid]
    s = SETTINGS[k % len(SETTINGS)]
    voice = 'a casual, calm young American woman'
    if fmt == 1:
        body = f"Handheld phone POV, {s}. Hands open a brown cardboard shipping box and lift out {P['look']}, showing them to the camera one by one."
    elif fmt == 2:
        pl = PLACES[2][k % 3]
        body = f"Three quick handheld cuts of the same product, {P['look']}: first placed on {pl[0]}, then on {pl[1]}, then on {pl[2]}. Natural daylight, casual phone video."
    elif fmt == 3:
        body = f"A young woman with shoulder-length brown hair and bangs, black turtleneck, in {s} with warm blurred lights behind her, holds two of the products up to the camera, one in each hand: {P['look']}. She tilts them slightly toward the lens."
    elif fmt == 4:
        act = 'massages a few drops of the ampoule onto her cheek with her fingertips' if pid == RICE else 'squeezes a small dab of the gel cream onto her fingertip and pats it on her cheek'
        body = f"Selfie-style phone video, {s}. A young woman with shoulder-length brown hair and bangs, black turtleneck, holds the product ({P['look']}) and {act} while talking to the camera."
    elif fmt == 5:
        obj = 'one white mixsoon RICE box' if pid == RICE else 'one cica hyal tube'
        body = f"Close-up on {s.split(' with ')[0]} surface. A hand slowly rotates {obj} to show front, side and back. Product reference: {P['look']}. Sunlight shadows."
    elif fmt == 6:
        act = 'drops a few drops of the dark black-rice liquid and then the milky white-rice liquid onto the back of the other hand and spreads them' if pid == RICE else 'squeezes a small amount of translucent gel cream onto the back of the other hand and spreads it'
        body = f"Close-up on a soft cream knit blanket and fluffy rug, cozy warm light. The products ({P['look']}) sit in the background. A hand {act}."
    elif fmt == 7:
        body = f"A young woman with shoulder-length brown hair and bangs, black turtleneck, in {s}, talks straight to the camera holding the product ({P['look']}), small playful smile."
    else:
        body = f"Selfie-style phone video, {s}. A young woman with shoulder-length brown hair and bangs, black turtleneck, walks through her routine at the sink with the product ({P['look']}) visible, simple quick actions for each step."
    speech = ' '.join(v['lines'])
    return (f"{body} {voice.capitalize()} says, in a relaxed natural voice with short pauses between sentences: \"{speech}\" "
            "Realistic smartphone footage, natural skin texture, vertical 9:16. Product labels must match the reference images exactly. "
            "No on-screen text, no subtitles, no captions, no watermark.")


def refs_for(fmt, pid):
    r = list(PROD[pid]['refs'])
    if fmt in (3, 4, 7, 8):
        r = r[:1] + ['woman']
    return [REF[x] for x in r]


TTS6 = ['maddie.reyes25', 'jakeyb.94', 'itsbrookelynn_0', 'tyler_does_stuff4', 'hannahgracexo_', 'emilyinbk_']
slots = []
for a in TTS6:
    for d in range(17, 22):
        slots.append((a, f'2026-12-{d}'))
for a in ['ka.yla.marie', 'soph.daily3']:
    for d in range(18, 22):
        slots.append((a, f'2026-12-{d}'))

used = {}
items = []
for si, (acc, date) in enumerate(slots):
    ai = (TTS6 + ['ka.yla.marie', 'soph.daily3']).index(acc)
    di = int(date[-2:])
    order = [RICE, CICA] if (ai + di) % 2 == 0 else [CICA, RICE]
    for n, pid in enumerate(order, 1):
        fmt = (ai * 3 + di * 2 + n * 5) % 8 + 1
        key = (fmt, pid)
        k = used.get(key, 0); used[key] = k + 1
        v = dict(V[key][k % 5])
        if 'comment' in v:
            v['hook'] = v['comment']
            v['commenter'] = COMMENTERS[(si + n) % len(COMMENTERS)]
        items.append(dict(idx=len(items), acc=acc, date=date, n=n, pid=pid, fmt=fmt, variant=k, hook=v['hook'],
                          comment=v.get('comment'), commenter=v.get('commenter'), lines=v['lines'], teaser=v['teaser'],
                          prompt=scene(fmt, pid, v, k), refs=refs_for(fmt, pid),
                          caption=f"{v['hook'][0].upper()+v['hook'][1:]}\n\n{PROD[pid]['name']}. {v['teaser']}\n\n{' '.join(PROD[pid]['tags'])}"))

json.dump(items, open('/home/claude/tts/plan.json', 'w'), ensure_ascii=False, indent=1)
from collections import Counter
print(len(items), Counter((i['fmt']) for i in items), max(used.values()))
print(Counter(used.values()))
