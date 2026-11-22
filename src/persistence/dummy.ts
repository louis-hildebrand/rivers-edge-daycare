import { Child } from "../model/Child";
import { Room } from "../model/Room";
import { Section } from "../model/Section";
import { Transition } from "../model/Transition";

// ===== Rooms =================================================================

const bees_room = new Room(1, "Bees", 8, 12, 24);
const kittens_room = new Room(2, "Kittens", 16, 18, 30);
const puppies_room = new Room(3, "Puppies", 16, 18, 30);

export function list_rooms(): Room[] {
    return [bees_room, kittens_room, puppies_room];
}

// ===== Sections ==============================================================

const bees_room_sec = new Section(1, "", bees_room);
const kittens_room_sec = new Section(2, "", kittens_room);
const puppies_room_junior = new Section(3, "junior", puppies_room);
const puppies_room_senior = new Section(4, "senior", puppies_room);

export function list_sections(): Section[] {
    return [bees_room_sec, kittens_room_sec, puppies_room_junior, puppies_room_senior];
}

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
const alice_transition = new Transition(true, true, days_from_now(1), bees_room_sec);
const alice = new Child(1, "Alice", "Allison", months_ago(9), undefined, alice_transition);
// Billy: Staying in bees room
const billy_transition = undefined;
const billy = new Child(2, "Billy", "Robertson", months_ago(18), bees_room_sec, billy_transition);
// Charlie: Moving from bees room to puppies junior
const charlie_transition = new Transition(true, false, days_from_now(2), puppies_room_junior);
const charlie = new Child(3, "Charlie", "Charles", months_ago(19), bees_room_sec, charlie_transition);
// Debbie: In bees room, leaving daycare
const debbie_transition = new Transition(true, true, days_from_now(3), undefined);
const debbie = new Child(4, "Debbie", "Dobson", months_ago(17), bees_room_sec, debbie_transition);
// Eli: Staying in kittens room
const eli_transition = undefined;
const eli = new Child(5, "Eli", "Elkas", months_ago(20), kittens_room_sec, eli_transition);
// Fiona: Staying in puppies room
const fiona_transition = undefined;
const fiona = new Child(6, "Fiona", "Fiona", months_ago(21), puppies_room_junior, fiona_transition);
// Gabby: Staying in puppies room
const gabby_transition = undefined;
const gabby = new Child(7, "Gabby", "Gabriel", months_ago(29), puppies_room_senior, gabby_transition);

export function list_children(): Child[] {
    return [alice, billy, charlie, debbie, eli, fiona, gabby];
}

export function list_transitions(): Transition[] {
    return [
        alice_transition,
        billy_transition,
        charlie_transition,
        debbie_transition,
        eli_transition,
        fiona_transition,
        gabby_transition,
    ].filter((x) => x !== undefined);
}
