import type { Lift, LineCode, Move, MoveKind, Packing, Rates, RequestStatus } from '../api/types.ts'
import type { Dict } from './ru.ts'

const money = (n: number) => `₴${n.toLocaleString('en-US')}`
const rooms = (kind: MoveKind, n: number) => `${n} ${kind === 'flat' ? 'room' : 'office room'}${n === 1 ? '' : 's'}`
const floor = (n: number, l: Lift) => `floor ${n}${n === 1 ? '' : l === 'none' ? ', no lift' : l === 'passenger' ? ', passenger lift' : ', cargo lift'}`

export const en: Dict = {
  locale: 'en-GB',
  title: 'Boxwood Movers: fixed-price moves in Dnipro',
  description: 'We move flats and small offices. The price is worked out in advance and stays the same on moving day.',
  money,
  rooms,
  lift: { none: 'No lift', passenger: 'Passenger', cargo: 'Cargo' },
  skip: 'Skip to content',
  menu: 'Menu',
  langLabel: 'Site language',
  retry: 'Try again',
  loading: 'Loading',

  nav: { calculator: 'Calculator', services: 'Services', tariffs: 'Rates', faq: 'Questions', contacts: 'Contacts', track: 'Track a move', main: 'Main menu' },

  errors: {
    offline: 'No connection to the server. Check your internet and try again.',
    unknown: 'Something broke on our side. Please try again.',
    signIn: 'Please sign in again',
    notFound: 'There is no such request',
    tooMany: 'Too many attempts. Wait a minute and try again.',
    checkFields: 'Check the marked fields',
    priceChanged: 'Our rates changed while you were filling in the form. The new price is already shown: check it and send the request again.',
    wrongStatus: 'This request cannot move to that status. Reload the page.',
    changedByOther: 'Another employee has just changed this request. Reload the page.',
    wrongLogin: 'Wrong login or password',
    storageFull: 'Your browser has no room left for the demo data',
  },

  home: {
    h1: 'Boxwood Movers: move your flat or office at a fixed price',
    scenes: 'Scenes', prev: 'Previous scene', next: 'Next scene', scene: (n) => `Scene ${n}`,
    slides: (r: Rates) => [
      { image: 'road', title: 'The price won’t grow on the way', text: 'We move flats and small offices in Dnipro and across the country. First we do the maths, then we drive. You pay exactly what we counted.', link: 'Get your price', to: '/calculator', alt: 'A turtle in a cap carries a sofa, an armchair and boxes on its shell; a frightened hare walks beside it with an estimate' },
      { image: 'stairs', title: 'Fifth floor, no lift', text: `Stairs are in the price from the start: ${money(r.carryPerFloor)} per room for every floor. Nobody will ask for more halfway up.`, link: 'See the rates', to: '/tariffs', alt: 'A turtle carries a fridge up the stairs while the hare looks on, estimate in paws' },
      { image: 'office', title: 'Your office moves over a weekend', text: 'We take the desks apart on Friday evening, and on Monday morning they stand in the new place. Monitors and papers travel in labelled boxes.', link: 'How we move offices', to: '/services', alt: 'A turtle carries desks, a bookcase and monitors; the hare sits in an office chair' },
    ],
    examples: 'What it costs', own: 'Price your own move', similar: 'Price a similar one',
    exampleKind: { flat: 'Flat', office: 'Office' },
    aboutTitle: 'About',
    about: 'Boxwood is a slow-growing shrub that keeps its shape. We are not in a hurry either: we arrive on time, carry things carefully and leave the price alone.',
    aboutLink: 'Where to find us',
    whyTitle: 'Why the price stays put',
    why: [
      ['Counted before you ask', 'Rooms, floors, lift, distance and packing. Every line is on the screen before you leave a phone number.'],
      ['Saved with the request', 'The whole calculation is stored with your request. The request has a number that shows both the price and the status.'],
      ['New rates, same price', 'If we raise our rates, only new calculations change. Your request keeps its own total.'],
    ],
    ticket: 'Request', ticketTotal: 'Price on record', ticketNote: 'Today, at the new rates',
    faqTitle: 'Common questions', faqAll: 'All questions',
    trackTitle: 'Already sent a request?', trackText: 'Enter its number and we’ll show you where things stand.',
  },

  calc: {
    title: 'Moving calculator',
    steps: ['What', 'From', 'To', 'Distance', 'Packing', 'Contacts'],
    stepOf: (n, all) => `Step ${n} of ${all}`,
    kind: 'What are we moving', kinds: { flat: 'A flat', office: 'An office' },
    roomsLabel: { flat: 'How many rooms', office: 'How many office rooms' },
    roomsHint: { flat: 'Leave out the kitchen and the hall, they are already in the price.', office: 'One office room is up to six desks.' },
    fromTitle: 'Where we pick up', toTitle: 'Where we deliver',
    floor: 'Floor', lift: 'Lift', less: 'Less', more: 'More',
    firstFloor: 'Ground level: carrying is free.',
    liftHint: { none: 'We use the stairs, every floor above the first is counted.', passenger: 'Large items go by the stairs, the rest takes several trips.', cargo: 'Everything fits in, carrying is free.' },
    km: 'Distance, km', kmTitle: 'How far is it',
    kmHint: (n) => `The first ${n} km are already in the price. The van’s way back is not counted.`,
    kmPresets: [[10, 'In the city'], [35, 'To the suburbs'], [80, 'To Zaporizhzhia'], [480, 'To Kyiv']],
    packingTitle: 'Who does the packing',
    packing: { none: 'I do', materials: 'I do, with your materials', full: 'You do' } as Record<Packing, string>,
    packingHint: { none: 'You already have boxes and wrap.', materials: 'We bring boxes, wrap and tape the day before.', full: 'We pack, label the boxes and unpack in the new place.' } as Record<Packing, string>,
    contactTitle: 'Who should we call',
    name: 'Your name', phone: 'Phone', date: 'Moving day', comment: 'Comment', commentHint: 'Optional: a piano, a narrow staircase, a gate in the yard',
    consent: 'You may store my contacts to get in touch about this request',
    fields: { name: 'Enter a name, up to 80 characters', phone: 'Check the number, for example +380 00 000 00 00', date: 'Pick a day from tomorrow to a year ahead', comment: 'No longer than 1000 characters', consent: 'We cannot call you back without this' },
    back: 'Back', next: 'Next', submit: (total) => `Send the request for ${total}`, sending: 'Sending',
    total: 'Your price', details: 'What it is made of',
    fixed: 'This total is saved with the request and will not change.',
    lines: { work: 'Loading and van', from: 'Carrying down', to: 'Carrying up', distance: 'Distance', packing: 'Packing' } as Record<LineCode, string>,
    free: 'free',
    alt: (kind, n) => `A turtle with its load: ${rooms(kind, n)}`,
    doneTitle: 'We have your request', doneNumber: 'Request number',
    doneText: 'We’ll call you today and agree on the time. Keep the number: it shows the status and the price.',
    doneLink: 'Open the status', again: 'Price another move',
  },

  describe: (m: Move) => {
    const packing = { none: 'you pack', materials: 'packing materials included', full: 'packing included' }[m.packing]
    return `${rooms(m.kind, m.rooms)}, ${floor(m.fromFloor, m.fromLift)} → ${floor(m.toFloor, m.toLift)}, ${m.km} km, ${packing}`
  },

  services: {
    title: 'What we move',
    intro: 'Flats of up to five rooms and offices of up to thirty desks. A crew has two to five people, and the van matches the volume.',
    items: [
      { image: 'flat-4', tone: 'green', title: 'Flats', text: 'We take furniture apart and put it back together, remove lamps and curtain rails, and cover the floors in the stairwell. Old furniture can go to the dump on the way.', list: ['Furniture taken apart and assembled', 'Covers for mattresses and sofas', 'Any floor, with or without a lift'], link: 'Price a flat', to: '/calculator?kind=flat' },
      { image: 'office-4', tone: 'blue', title: 'Small offices', text: 'We move in the evening or over a weekend, so nobody loses a working day. Every desk is labelled and set up in the same order.', list: ['A seating plan for the new place', 'Boxes numbered by desk', 'Separate packing for monitors'], link: 'Price an office', to: '/calculator?kind=office&rooms=3' },
      { image: 'flat-1', tone: 'yellow', title: 'Packing', text: 'Pack yourself, take our materials or leave it all to us. Then dishes, books and clothes travel in labelled boxes.', list: ['Boxes, wrap and tape', 'Wardrobe boxes for clothes on hangers', 'Unpacking and cardboard removal'], link: 'Price with packing', to: '/calculator?packing=full' },
    ],
    notTitle: 'What we don’t move',
    not: ['Animals, and plants taller than two metres', 'Gas cylinders, paint and solvents', 'Money, jewellery and documents: keep them with you', 'Safes and machines heavier than 300 kg'],
  },

  tariffs: {
    title: 'Rates',
    since: (date) => `In force since ${date}`,
    intro: 'The calculator uses exactly these rates. There are no other lines in a calculation.',
    groups: { work: 'Loading and van', stairs: 'Floors', road: 'Distance', packing: 'Packing' },
    rates: {
      flatBase: ['Flat: van and crew', 'per move'], flatRoom: ['Each room', 'per room'],
      officeBase: ['Office: van and crew', 'per move'], officeRoom: ['Each office room', 'per room'],
      carryPerFloor: ['No lift', 'per room for every floor above the first'], passengerLift: ['Passenger lift', 'per room'],
      kmIncluded: ['Distance already in the price', 'km'], perKm: ['Every further kilometre', 'per km'],
      materials: ['Boxes, wrap and tape', 'per room'], fullPacking: ['We pack and unpack', 'per room'],
    },
    cargo: ['Cargo lift or first floor', 'free'],
    exampleTitle: 'How it adds up',
    cta: 'Get your price',
  },

  faq: {
    title: 'Questions and answers',
    items: [
      ['Is it certain that the price won’t grow on moving day?', 'It won’t, as long as the move matches the request. Floors, lift, distance and packing are already counted. The crew arrives with your calculation and sees the same total as you.'],
      ['What if I have more things than I thought?', 'The price depends on the number of rooms, not boxes. We only recalculate if there are more rooms or the address has changed. You hear the new total before loading and decide whether to go ahead.'],
      ['What happens to my request if you raise the rates?', 'Nothing. A request keeps its own calculation. New rates apply only to people who calculate after the change.'],
      ['When and how do I pay?', 'After unloading, by card or in cash. We take no deposit.'],
      ['The lift broke down on moving day. Who pays?', 'We do. If your request says there is a lift, the price stays as if it worked.'],
      ['What if something gets damaged?', 'We take a photo, write it down in a report and pay for the repair. If it can’t be repaired, we pay what it was worth.'],
      ['How early should I send a request?', 'A week ahead is best. At the end of the month and at weekends the vans are busier.'],
      ['Can I cancel?', 'Yes, free of charge until the crew has left. Call us and give the request number.'],
    ],
    more: 'Didn’t find your answer? Call us any day from 8 am to 8 pm.',
  },

  contacts: {
    title: 'Contacts',
    rows: [['Where', 'Dnipro, Novi Kodaky district'], ['When', 'every day, 8 am to 8 pm'], ['Phone', '+380 00 000 00 00'], ['Email', 'hello@boxwood.example']],
    text: 'A piano, a narrow staircase or a yard with a gate is easiest to explain by phone. If you only need a price, the calculator is faster.',
    area: 'Where we go', areaText: 'Around Dnipro and the region every day. To other cities, up to 1000 km, by appointment.',
    alt: 'A frightened hare holding an estimate',
  },

  track: {
    title: 'Track a move', label: 'Request number', placeholder: 'K7MD-42XR', button: 'Show',
    hint: 'Eight characters; case and the hyphen don’t matter.', demo: 'In the demo, try', empty: 'Enter the request number',
    date: 'Moving day', price: 'Price', keeps: 'Saved with the request, it will not change.',
    status: { new: 'Request received', confirmed: 'Time confirmed', onTheWay: 'On the way', done: 'Move completed', cancelled: 'Request cancelled' } as Record<RequestStatus, string>,
    statusText: { new: 'We’ll call you and agree on the time.', confirmed: 'The crew and the van are booked for you.', onTheWay: 'Your things are on the road.', done: 'Thank you for moving with us.', cancelled: 'If you change your mind, calculate the move again.' } as Record<RequestStatus, string>,
  },

  footer: { note: 'The company, address and phone numbers are made up: this is a portfolio project.', demo: 'Requests stay in your browser and are not sent anywhere.', staff: 'For staff' },
  notFound: { title: 'We don’t go there', text: 'This page does not exist. But you can still price a move.', link: 'To the calculator' },

  admin: {
    title: 'Admin', nav: 'Admin sections', requests: 'Requests', tariffs: 'Rates', signOut: 'Sign out', site: 'Open the site',
    demo: 'This is a demo: only you see the changes, they are kept in your browser.',
    loginTitle: 'Staff sign-in', login: 'Login', password: 'Password', signIn: 'Sign in', signInDemo: 'Enter the demo',
    loginDemo: 'This is a demo, no password needed. Inside you can handle requests and change the rates.',
    all: 'All', status: { new: 'New', confirmed: 'Confirmed', onTheWay: 'On the way', done: 'Completed', cancelled: 'Cancelled' },
    one: { new: 'New', confirmed: 'Confirmed', onTheWay: 'On the way', done: 'Completed', cancelled: 'Cancelled' },
    action: { new: '', confirmed: 'Confirm', onTheWay: 'Crew has left', done: 'Complete', cancelled: 'Cancel request' },
    empty: 'Nothing here yet', created: 'Created', phone: 'Phone', date: 'Moving day', move: 'Move', comment: 'Comment', price: 'Price on record',
    oldPrice: (now) => `Calculated at earlier rates. At the current ones it would be ${now}, but the request keeps its price.`,
    note: 'Internal note', saveNote: 'Save note', noteSaved: 'Note saved', moved: (code, status) => `${code}: ${status.toLowerCase()}`,
    tariffIntro: 'New rates take effect at once and only for new calculations. Prices in existing requests do not change.',
    saveTariff: 'Apply new rates', tariffSaved: 'New rates are in force', tariffSame: 'Change at least one rate',
    rateError: 'A whole number from 0 to 1,000,000', kmError: 'A whole number from 0 to 1000',
    preview: 'How prices will change', was: 'Now', will: 'After', history: 'Rate history', current: 'in force',
    unit: 'km',
  },
}
