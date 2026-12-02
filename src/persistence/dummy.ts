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
const alice = new Child(1, "Alice", "Allison", months_ago(9), alice_transition);
// Billy: Staying in bees room
const billy_transition = undefined;
const billy = new Child(2, "Billy", "Robertson", months_ago(18), billy_transition);
// Charlie: Moving from bees room to puppies junior
const charlie_transition = new Transition(true, false, days_from_now(2), BEES_SEC_ID, PUPPIES_JUNIOR_ID);
const charlie = new Child(3, "Charlie", "Charles", months_ago(19), charlie_transition);
// Debbie: In bees room, leaving daycare
const debbie_transition = new Transition(true, true, days_from_now(3), BEES_SEC_ID, OUTLIST_SEC_ID);
const debbie = new Child(4, "Debbie", "Dobson", months_ago(17), debbie_transition);
// Eli: Staying in kittens room
const eli_transition = undefined;
const eli = new Child(5, "Eli", "Elkas", months_ago(20), eli_transition);
// Fiona: Staying in puppies room
const fiona_transition = undefined;
const fiona = new Child(6, "Fiona", "Fiona", months_ago(21), fiona_transition);
// Gabby: Staying in puppies room
const gabby_transition = undefined;
const gabby = new Child(7, "Gabby", "Gabriel", months_ago(29), gabby_transition);
// Henry: Moving from puppies junior to puppies senior
const harry_transition = new Transition(false, false, days_from_now(4), PUPPIES_JUNIOR_ID, PUPPIES_SENIOR_ID);
const harry = new Child(8, "Harry", "Harrison", months_ago(28), harry_transition);

// ===== Sections ==============================================================

const waitlist_sec = new Section(WAITLIST_SEC_ID, "", [alice]);
const outlist_sec = new Section(OUTLIST_SEC_ID, "", []);
const bees_room_sec = new Section(BEES_SEC_ID, "", [billy, charlie, debbie]);
const kittens_room_sec = new Section(KITTENS_SEC_ID, "", [eli]);
const puppies_room_junior = new Section(PUPPIES_JUNIOR_ID, "junior", [fiona, harry]);
const puppies_room_senior = new Section(PUPPIES_SENIOR_ID, "senior", [gabby]);

// ===== Rooms =================================================================

const waitlist = new Room(1, "Waitlist", 999, 0, 999, true, false, [waitlist_sec]);
const outlist = new Room(2, "Outlist", 999, 0, 999, false, true, [outlist_sec]);
const bees_room = new Room(3, "Bees", 8, 12, 24, false, false, [bees_room_sec]);
const kittens_room = new Room(4, "Kittens", 16, 18, 30, false, false, [kittens_room_sec]);
const puppies_room = new Room(5, "Puppies", 16, 18, 30, false, false, [puppies_room_junior, puppies_room_senior]);

export function list_rooms(): Room[] {
    return [waitlist, bees_room, kittens_room, puppies_room, outlist];
}
