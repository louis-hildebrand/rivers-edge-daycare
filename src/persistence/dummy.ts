import { CapacityRule } from "../model/CapacityRule";
import { Child } from "../model/Child";
import { Room } from "../model/Room";
import { Section } from "../model/Section";
import { Transition } from "../model/Transition";

const WAITLIST_SEC_ID = 1;
const OUTLIST_SEC_ID = 2;
const BEES_SEC_ID = 3;
const KITTENS_SEC_ID = 4;
const PUPPIES_JUNIOR_ID = 5;
const PUPPIES_SENIOR_ID = 6;

// ===== Children and transitions ==============================================

const DAYS_PER_MONTH = 31;
function months_ago(n: number): Date {
    // Very approximate
    const d = new Date();
    d.setDate(d.getDate() - n * DAYS_PER_MONTH);
    return d;
}

function days_from_now(n: number): Date {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
}

// Alice: On waiting list, going into bees room
const alice_transition = new Transition(true, true, days_from_now(1), WAITLIST_SEC_ID, BEES_SEC_ID);
const alice = new Child(1, "Alice", "Allison", months_ago(12), alice_transition);
// Billy: Staying in bees room
const billy_transition = new Transition(false, false, new Date(), BEES_SEC_ID, BEES_SEC_ID);
const billy = new Child(2, "Billy", "Robertson", months_ago(18), billy_transition);
// Charlie: Moving from bees room to puppies junior
const charlie_transition = new Transition(true, false, days_from_now(2), BEES_SEC_ID, PUPPIES_JUNIOR_ID);
const charlie = new Child(3, "Charlie", "Charles", months_ago(19), charlie_transition);
// Debbie: In bees room, leaving daycare
const debbie_transition = new Transition(true, true, days_from_now(3), BEES_SEC_ID, OUTLIST_SEC_ID);
const debbie = new Child(4, "Debbie", "Dobson", months_ago(17), debbie_transition);
// Eli: Staying in kittens room
const eli_transition = new Transition(false, false, new Date(), KITTENS_SEC_ID, KITTENS_SEC_ID);
const eli = new Child(5, "Eli", "Elkas", months_ago(20), eli_transition);
// Fiona: Staying in puppies room
const fiona_transition = new Transition(false, false, new Date(), PUPPIES_JUNIOR_ID, PUPPIES_JUNIOR_ID);
const fiona = new Child(6, "Fiona", "Fiona", months_ago(21), fiona_transition);
// Gabby: Staying in puppies room
const gabby_transition = new Transition(false, false, new Date(), PUPPIES_SENIOR_ID, PUPPIES_SENIOR_ID);
const gabby = new Child(7, "Gabby", "Gabriel", months_ago(29), gabby_transition);
// Harry: Moving from puppies junior to puppies senior
const harry_transition = new Transition(false, false, days_from_now(4), PUPPIES_JUNIOR_ID, PUPPIES_SENIOR_ID);
const harry = new Child(8, "Harry", "Harrison", months_ago(28), harry_transition);
// Ivan: Staying on waitlist
const ivan_transition = new Transition(false, false, new Date(), WAITLIST_SEC_ID, WAITLIST_SEC_ID);
const ivan = new Child(9, "Ivan", "Ivanov", months_ago(8), ivan_transition);

const all_children = [alice, billy, charlie, debbie, eli, fiona, gabby, harry, ivan];

export function save_child(child_to_save: Child): Child {
    child_to_save.id = all_children.reduce((acc, c) => Math.max(acc, c.id), 0);
    child_to_save.id += 1;
    all_children.push(child_to_save);
    return child_to_save;
}

// ===== Sections ==============================================================

const waitlist_sec = new Section(WAITLIST_SEC_ID, "default", [alice, ivan]);
const outlist_sec = new Section(OUTLIST_SEC_ID, "default", []);
const bees_room_sec = new Section(BEES_SEC_ID, "default", [billy, charlie, debbie]);
const kittens_room_sec = new Section(KITTENS_SEC_ID, "default", [eli]);
const puppies_room_junior = new Section(PUPPIES_JUNIOR_ID, "junior", [fiona, harry]);
const puppies_room_senior = new Section(PUPPIES_SENIOR_ID, "senior", [gabby]);

const all_sections = [
    waitlist_sec,
    outlist_sec,
    bees_room_sec,
    kittens_room_sec,
    puppies_room_junior,
    puppies_room_senior,
];

export function save_section(section_to_save: Section): Section {
    section_to_save.id = all_sections.reduce((acc, s) => Math.max(acc, s.id), 0);
    section_to_save.id += 1;
    all_sections.push(section_to_save);
    return section_to_save;
}

// ===== RATIOS ================================================================

const puppies_ratio_1 = new CapacityRule(1, 18, 24, 6);
const puppies_ratio_2 = new CapacityRule(2, 24, 30, 10);

const all_ratios = [puppies_ratio_1, puppies_ratio_2];

export function save_ratio(ratio_to_save: CapacityRule): CapacityRule {
    ratio_to_save.id = all_ratios.reduce((acc, r) => Math.max(acc, r.id), 0);
    ratio_to_save.id += 1;

    all_ratios.push(ratio_to_save);

    return ratio_to_save;
}

// ===== Rooms =================================================================

const waitlist = new Room(1, "Waitlist", 999, 0, 999, 0, true, false, [waitlist_sec], []);
const outlist = new Room(2, "Outlist", 999, 0, 999, 0, false, true, [outlist_sec], []);
const bees_room = new Room(3, "Bees", 8, 12, 24, 1, false, false, [bees_room_sec], []);
const kittens_room = new Room(4, "Kittens", 16, 18, 30, 1, false, false, [kittens_room_sec], []);
const puppies_room = new Room(
    5,
    "Puppies",
    16,
    18,
    30,
    2,
    false,
    false,
    [puppies_room_junior, puppies_room_senior],
    [puppies_ratio_1, puppies_ratio_2],
);

const all_rooms = [kittens_room, waitlist, puppies_room, outlist, bees_room];

export function save_room(room_to_save: Room): Room {
    room_to_save.id = all_rooms.reduce((acc, r) => Math.max(acc, r.id), 0);
    room_to_save.id += 1;

    if (room_to_save.sections.length !== 0) {
        throw Error("new room should not have any sections");
    }
    const section_to_save = save_section(new Section(-1, "default", []));
    room_to_save.sections = [section_to_save];

    all_rooms.push(room_to_save);

    return room_to_save;
}

export function list_rooms(): Room[] {
    // Deliberately return this in kind of a random order to test that the frontend sorts it correctly
    return all_rooms.map((x) => x);
}
