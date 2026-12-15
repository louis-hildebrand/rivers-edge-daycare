<script setup lang="ts">
import { ref } from "vue";
import {
    list_rooms,
    save_section as persist_save_section,
    save_ratio as persist_save_ratio,
    save_child as persist_save_child,
    save_room as persist_save_room,
} from "../persistence/dummy";
import { Child } from "../model/Child";
import { Room } from "../model/Room";
import { Section } from "../model/Section";
import { Transition } from "../model/Transition";
import { CapacityRule } from "../model/CapacityRule";

// ===== CONTROLLER ============================================================
// TODO: Move this to the backend?
// TODO: Write unit tests

enum TransitionType {
    None,
    SameRoom,
    In,
    Out,
}

function age_in_months(child: Child): number {
    const today = new Date();
    const birth = child.birth_date;
    const yearDiff = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    // TODO: I should consider the day of the month too
    return 12 * yearDiff + monthDiff;
}

function transition_type(transition: Transition | undefined, current_room: Room): TransitionType {
    if (!transition) {
        // Not going anywhere
        return TransitionType.None;
    }

    const [source_room] = look_up_section(transition.source_id);

    const [dest_room] = look_up_section(transition.destination_id);

    if (source_room == dest_room) {
        return TransitionType.SameRoom;
    }
    if (source_room.id == current_room.id) {
        return TransitionType.Out;
    }
    if (dest_room.id == current_room.id) {
        return TransitionType.In;
    }
    throw Error(
        `transition from ${transition.source_id} to ${transition.destination_id} is unrelated to room ${current_room.id}`,
    );
}

function look_up_section(section_id: number): [Room, Section] {
    // TODO: Have a map from ID to section, to avoid this repeated search?
    const result = all_rooms.value
        .flatMap((r) => r.sections.map<[Room, Section]>((s) => [r, s]))
        .find(([, s]) => s.id == section_id);
    if (!result) {
        throw Error(`section not found: ${section_id}`);
    }
    return result;
}

function legal_transitions(child: Child): Array<[number, number, string, string]> {
    const [current_room, current_section] = look_up_section(child.transition.source_id);
    // NOTE: allow transitions TO the waitlist in case the user misclicked and wants
    // to undo a transition
    const all_sections = all_rooms.value.flatMap((r) => r.sections.map<[Room, Section]>((s) => [r, s]));
    return all_sections.map(([dest_room, dest_sec]) => {
        let str: string;
        if (dest_sec.id == current_section.id) {
            str = "-";
        } else {
            const from = display_room_and_section(current_room, current_section);
            const to = display_room_and_section(dest_room, dest_sec);
            // TODO: Use an HTML arrow here, instead of this janky arrow
            str = `${from} --> ${to}`;
        }
        const key = JSON.stringify([current_section.id, dest_sec.id]);
        return [current_section.id, dest_sec.id, str, key];
    });
}

function project_children_in_room(room: Room): number {
    return list_children_by_room(room).filter(([c]) => {
        switch (transition_type(c.transition, room)) {
            case TransitionType.None:
            case TransitionType.SameRoom:
            case TransitionType.In:
                return true;
            case TransitionType.Out:
                return false;
        }
    }).length;
}

function project_total_children(): number {
    return all_rooms.value
        .filter((r) => !r.is_waitlist && !r.is_outlist)
        .map(project_children_in_room)
        .reduce((acc, x) => acc + x);
}

// ===== DISPLAY FUNCTIONS =====================================================

function has_multiple_sections(room: Room | undefined): boolean {
    return (room?.sections.length || 0) > 1;
}

function display_room_and_section(room: Room, section: Section): string {
    return has_multiple_sections(room) ? `${room.name} (${section.name})` : room.name;
}

function child_css_class(child: Child, current_room: Room): string {
    const type = transition_type(child.transition, current_room);
    switch (type) {
        case TransitionType.In:
            return "incoming-child";
        case TransitionType.Out:
            return "outgoing-child";
        case TransitionType.None:
        case TransitionType.SameRoom:
            return "";
    }
}

function is_fake_room(room: Room): boolean {
    return room.is_waitlist || room.is_outlist;
}

function today_yyyy_mm_dd(): string {
    const options: Intl.DateTimeFormatOptions = { year: "numeric", month: "2-digit", day: "2-digit" };
    return new Date().toLocaleDateString(undefined, options);
}

function sort_children(a: Child, b: Child): number {
    // Don't sort by transition type (staying, leaving, incoming); that would cause the order to
    // change when you edit a child's transition, which is pretty annoying.
    return a.birth_date.getDate() - b.birth_date.getDate();
}

function sort_room(a: Room, b: Room): number {
    // Put waitlist first and outlist last
    const categorize = (r: Room) => {
        if (r.is_waitlist) {
            return 0;
        } else if (r.is_outlist) {
            return 2;
        } else {
            return 1;
        }
    };
    const a_category = categorize(a);
    const b_category = categorize(b);
    if (a_category != b_category) {
        return a_category - b_category;
    }

    // Sort by minimum age
    if (a.min_age_months != b.min_age_months) {
        return a.min_age_months - b.min_age_months;
    }

    // Sort by maximum age
    if (a.max_age_months != b.max_age_months) {
        return a.max_age_months - b.max_age_months;
    }

    return a.name.localeCompare(b.name);
}

// ===== REACTIVE STATE ========================================================
const all_rooms = ref(init_all_rooms());

function init_all_rooms(): Array<Room> {
    return list_rooms().sort((a, b) => sort_room(a, b));
}

function list_children_by_room(room: Room): Array<[Child, Section]> {
    const section_ids_here = new Set(room.sections.map((s) => s.id));
    const current_children = room.sections.flatMap((s) => s.children.map<[Child, Section]>((c) => [c, s]));
    const incoming_children = all_rooms.value
        .filter((r) => r.id != room.id)
        .flatMap((r) =>
            r.sections.flatMap((s) =>
                s.children.flatMap<[Child, Section]>((c) => {
                    const dest_section_id = c.transition?.destination_id;
                    if (dest_section_id !== undefined && section_ids_here.has(dest_section_id)) {
                        const [, dest_section] = look_up_section(dest_section_id);
                        return [[c, dest_section]];
                    } else {
                        return [];
                    }
                }),
            ),
        );
    return current_children.concat(incoming_children).sort(([a], [b]) => sort_children(a, b));
}

function reset_approvals(child: Child) {
    child.transition.educator_approved = false;
    child.transition.parent_approved = false;
}

function move_child(child_to_move: Child) {
    const [, source_section] = look_up_section(child_to_move.transition.source_id);
    const [dest_room, dest_section] = look_up_section(child_to_move.transition.destination_id);

    source_section.children = source_section.children.filter((c) => c.id != child_to_move.id);
    if (dest_room.is_outlist) {
        // Don't add children to the outlist; just delete them.
        // TODO: Call the backend to delete the child's data too
        return;
    }
    dest_section.children.push(child_to_move);

    child_to_move.transition = new Transition(false, false, new Date(), dest_section.id, dest_section.id);
}

function can_move_child(child: Child): boolean {
    return child.is_moving && child.transition.educator_approved && child.transition.parent_approved;
}

function validate_room_capacity(room: Room) {
    const is_valid = typeof room.capacity === "number" && room.capacity >= 0;
    if (!is_valid) {
        const current_projection = project_children_in_room(room);
        room.capacity = current_projection;
    }
}

function validate_room_min_age(room: Room) {
    if (typeof room.min_age_months !== "number") {
        room.min_age_months = room.max_age_months;
    }
    if (room.min_age_months > room.max_age_months) {
        room.max_age_months = room.min_age_months;
    }
}

function validate_room_max_age(room: Room) {
    if (typeof room.max_age_months !== "number") {
        room.max_age_months = room.min_age_months;
    }
    if (room.min_age_months > room.max_age_months) {
        room.min_age_months = room.max_age_months;
    }
}

// ===== REACTIVE STATE: NEW CHILD =============================================
const new_child = ref(init_new_child());

function init_new_child(): Child {
    const waitlist = all_rooms.value.find((r) => r.is_waitlist);
    if (!waitlist) {
        throw Error("no waitlist found");
    }
    if (waitlist.sections.length == 0) {
        throw Error("waitlist has no sections");
    }
    const waitlist_sec = waitlist.sections[0];

    const transition = new Transition(false, false, new Date(), waitlist_sec.id, waitlist_sec.id);
    return new Child(-1, "", "", new Date(), transition);
}

function is_new_child_valid(): boolean {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return (
        !!new_child.value.first_name &&
        !!new_child.value.last_name &&
        // TODO: Test that this works as expected
        new_child.value.birth_date.getTime() <= yesterday.getTime()
    );
}

function save_new_child() {
    const child_to_save = persist_save_child(new_child.value);

    const [, section] = look_up_section(child_to_save.transition.source_id);
    section.children.push(child_to_save);

    new_child.value = init_new_child();
}

// ===== REACTIVE STATE: NEW SECTION ===========================================
const new_section_by_room = ref(init_new_section_by_room());

function init_new_section_by_room(): Record<number, Section> {
    return all_rooms.value
        .map<[number, Section]>((r) => [r.id, init_new_section()])
        .reduce<Record<number, Section>>((acc, [rid, sec]) => {
            acc[rid] = sec;
            return acc;
        }, {});
}

function init_new_section(): Section {
    return new Section(-1, "", []);
}

function save_new_section(room: Room) {
    let section_to_save = new_section_by_room.value[room.id];
    section_to_save.name = section_to_save.name.trim();

    section_to_save = persist_save_section(section_to_save);

    room.sections.push(section_to_save);

    new_section_by_room.value[room.id] = init_new_section();
}

function can_save_new_section(room: Room) {
    const section_to_save = new_section_by_room.value[room.id];
    return section_to_save.name.trim().length > 0;
}

function delete_section(room: Room, section_to_delete: Section) {
    // TODO: Double-check that this is even allowed
    // TODO: Persist this change
    room.sections = room.sections.filter((s) => s.id != section_to_delete.id);
}

function can_delete_section(room: Room, section_to_delete: Section) {
    return (
        // Don't delete a section with children in it
        section_to_delete.children.length == 0 &&
        // Don't delete the last section
        room.sections.length > 1
    );
}

// ===== REACTIVE STATE: NEW CAPACITY RULE =====================================
const new_ratio_by_room = ref(init_new_ratio_by_room());

function init_new_ratio_by_room(): Record<number, CapacityRule> {
    return all_rooms.value
        .map<[number, CapacityRule]>((r) => [r.id, init_new_ratio(r)])
        .reduce<Record<number, CapacityRule>>((acc, [rid, rule]) => {
            acc[rid] = rule;
            return acc;
        }, {});
}

function init_new_ratio(room: Room): CapacityRule {
    return new CapacityRule(-1, room.min_age_months, room.max_age_months, 1);
}

function save_new_ratio(room: Room) {
    let ratio_to_save = new_ratio_by_room.value[room.id];

    ratio_to_save = persist_save_ratio(ratio_to_save);

    room.ratios.push(ratio_to_save);

    new_ratio_by_room.value[room.id] = init_new_ratio(room);
}

function can_save_new_ratio(room: Room) {
    const ratio_to_delete = new_ratio_by_room.value[room.id];

    return (
        ratio_to_delete.min_age_months < ratio_to_delete.max_age_months && ratio_to_delete.max_children_per_educator > 0
    );
}

function delete_ratio(room: Room, ratio_to_delete: CapacityRule) {
    room.ratios = room.ratios.filter((r) => r.id !== ratio_to_delete.id);
}

// ===== REACTIVE STATE: NEW ROOM ==============================================
const new_room = ref(init_new_room());

const DEFAULT_CAPACITY = 10;
const DEFAULT_MIN_AGE = 12;
const DEFAULT_MAX_AGE = 24;
const DEFAULT_NUMBER_OF_EMPLOYEES = 0;

function init_new_room(): Room {
    return new Room(
        -1,
        "",
        DEFAULT_CAPACITY,
        DEFAULT_MIN_AGE,
        DEFAULT_MAX_AGE,
        DEFAULT_NUMBER_OF_EMPLOYEES,
        false,
        false,
        [],
        [],
    );
}

function save_new_room() {
    persist_save_room(new_room.value);

    new_section_by_room.value[new_room.value.id] = init_new_section();
    all_rooms.value = init_all_rooms();

    new_room.value = init_new_room();
}

function can_save_new_room(): boolean {
    return new_room.value.name.trim().length > 0;
}

function delete_room(room_to_delete: Room) {
    // TODO: Double-check that this is even allowed
    // TODO: Persist this change
    all_rooms.value = all_rooms.value.filter((r) => r.id != room_to_delete.id);
}

function can_delete_room(room_to_delete: Room): boolean {
    return (
        !room_to_delete.is_waitlist && !room_to_delete.is_outlist && list_children_by_room(room_to_delete).length == 0
    );
}

// ===== REACTIVE STATE: SHOW/HIDE ROOM DETAILS ================================
const show_details_by_room = ref(init_show_details_by_room());

function init_show_details_by_room(): Record<number, boolean> {
    return all_rooms.value
        .filter((r) => !is_fake_room(r))
        .map<[number, boolean]>((r) => [r.id, false])
        .reduce<Record<number, boolean>>((acc, [rid, b]) => {
            acc[rid] = b;
            return acc;
        }, {});
}

function expand_room_details(room: Room) {
    show_details_by_room.value[room.id] = true;
}

function hide_room_details(room: Room) {
    show_details_by_room.value[room.id] = false;
}

function should_show_room_details(room: Room): boolean {
    return show_details_by_room.value[room.id];
}
</script>

<template>
    <main>
        <h1>River's Edge Daycare - Projections</h1>
        <p>PROTOTYPE: CHANGES WILL BE LOST WHEN THE APP IS CLOSED</p>
        <section v-for="room in all_rooms" v-bind:key="room?.id">
            <div class="room-header">
                <div class="room-header-left">
                    <h2><input v-model="room.name" /></h2>
                    <!-- Delete button -->
                    <button @click="delete_room(room)" :disabled="!can_delete_room(room)">&cross;</button>
                </div>
                <div>
                    <span><b>children:</b> {{ project_children_in_room(room) }}</span>
                </div>
            </div>
            <div v-if="should_show_room_details(room)" class="room-details">
                <span class="age-range">
                    <b>Ages</b>
                    <span>
                        <input
                            type="number"
                            v-model="room.min_age_months"
                            min="0"
                            @change="validate_room_min_age(room)"
                        />
                        to
                        <input
                            type="number"
                            v-model="room.max_age_months"
                            min="0"
                            @change="validate_room_max_age(room)"
                        />
                        months
                    </span>
                </span>
                <span class="room-capacity">
                    <b>Capacity</b>
                    <input type="number" v-model="room.capacity" min="0" @change="validate_room_capacity(room)" />
                </span>
                <span class="educator-count">
                    <b>Educators</b>
                    <input type="number" v-model="room.number_of_educators" min="0" />
                </span>
                <div class="section-list">
                    <b>Sections</b>
                    <span v-for="section in room.sections" :key="section.id">
                        <input type="text" v-model="section.name" placeholder="section name" />
                        <!-- TODO: Add a little tooltip explaining why it can't be deleted -->
                        <button @click="delete_section(room, section)" :disabled="!can_delete_section(room, section)">
                            &cross;
                        </button>
                    </span>
                    <span>
                        <input type="text" v-model="new_section_by_room[room.id].name" placeholder="section name" />
                        <!-- TODO: Add a little tooltip explaining why it can't be saved -->
                        <button @click="save_new_section(room)" :disabled="!can_save_new_section(room)">
                            &#10004;
                        </button>
                    </span>
                </div>
                <div class="ratios-list">
                    <b>Ratios</b>
                    <span v-for="ratio in room.ratios" :key="ratio.id">
                        <input
                            type="number"
                            v-model="ratio.min_age_months"
                            :min="room.min_age_months"
                            :max="room.max_age_months"
                        />
                        to
                        <input
                            type="number"
                            v-model="ratio.max_age_months"
                            :min="room.min_age_months"
                            :max="room.max_age_months"
                        />
                        months:
                        <input type="number" v-model="ratio.max_children_per_educator" :min="1" />
                        {{ ratio.max_children_per_educator === 1 ? "child" : "children" }} per educator
                        <button @click="delete_ratio(room, ratio)">&cross;</button>
                    </span>
                    <span class="new-ratio">
                        <input
                            type="number"
                            v-model="new_ratio_by_room[room.id].min_age_months"
                            :min="room.min_age_months"
                            :max="room.max_age_months"
                        />
                        to
                        <input
                            type="number"
                            v-model="new_ratio_by_room[room.id].max_age_months"
                            :min="room.min_age_months"
                            :max="room.max_age_months"
                        />
                        months:
                        <input type="number" v-model="new_ratio_by_room[room.id].max_children_per_educator" :min="1" />
                        {{ new_ratio_by_room[room.id].max_children_per_educator === 1 ? "child" : "children" }} per
                        educator
                        <button @click="save_new_ratio(room)" :disabled="!can_save_new_ratio(room)">&#10004;</button>
                    </span>
                </div>
                <div @click="hide_room_details(room)" class="show-less">Show less...</div>
            </div>
            <div v-else-if="!is_fake_room(room)" @click="expand_room_details(room)" class="show-more">Show more...</div>
            <table>
                <thead>
                    <tr>
                        <th colspan="2">Name</th>
                        <th>Birth</th>
                        <th>Months</th>
                        <th v-if="has_multiple_sections(room)">Section</th>
                        <th colspan="2">Moving</th>
                        <th>Educator</th>
                        <th>Parent</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="[child, section] in list_children_by_room(room)"
                        :key="child.id"
                        :class="child_css_class(child, room)"
                    >
                        <td><input type="text" v-model="child.first_name" /></td>
                        <td><input type="text" v-model="child.last_name" /></td>
                        <!-- TODO: Use a fancier date picker (e.g., from Bootstrap Vue)? -->
                        <td><input type="date" v-model="child.birth_date_str" :max="today_yyyy_mm_dd()" /></td>
                        <td>{{ age_in_months(child) }}</td>
                        <td v-if="has_multiple_sections(room)">{{ section.name }}</td>
                        <td>
                            <select v-model="child.transition.source_dest_id" @change="reset_approvals(child)">
                                <option
                                    v-for="[from_id, to_id, name, key] in legal_transitions(child)"
                                    :key="key"
                                    :value="[from_id, to_id]"
                                >
                                    {{ name }}
                                </option>
                            </select>
                        </td>
                        <td>
                            <input v-if="child.is_moving" type="date" v-model="child.transition.planned_date_str" />
                        </td>
                        <td><input type="checkbox" v-model="child.transition.educator_approved" /></td>
                        <td><input type="checkbox" v-model="child.transition.parent_approved" /></td>
                        <td>
                            <!-- TODO: Add a little tooltip explaining why the transition is not currently valid -->
                            <button
                                @click="move_child(child)"
                                :disabled="!can_move_child(child)"
                                v-if="child.is_moving"
                            >
                                Move Now
                            </button>
                        </td>
                    </tr>
                    <tr v-if="room.is_waitlist">
                        <td><input type="text" v-model="new_child.first_name" placeholder="first name" /></td>
                        <td><input type="text" v-model="new_child.last_name" placeholder="first name" /></td>
                        <td><input type="date" v-model="new_child.birth_date_str" :max="today_yyyy_mm_dd()" /></td>
                        <td>{{ age_in_months(new_child) }}</td>
                        <td v-if="has_multiple_sections(room)"></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td><button @click="save_new_child()" :disabled="!is_new_child_valid()">Add</button></td>
                    </tr>
                </tbody>
            </table>
        </section>
        <section class="new-room">
            <h2>
                <input type="text" v-model="new_room.name" placeholder="room name" />
                <span>0 / <input type="number" v-model="new_room.capacity" /></span>
            </h2>
            <span>
                <input
                    type="number"
                    v-model="new_room.min_age_months"
                    min="0"
                    @change="validate_room_min_age(new_room)"
                />
                to
                <input
                    type="number"
                    v-model="new_room.max_age_months"
                    min="0"
                    @change="validate_room_max_age(new_room)"
                />
                months
            </span>
            <button @click="save_new_room()" :disabled="!can_save_new_room()">Add</button>
        </section>
        <div id="total-projection-container">
            <div id="total-projection-content">
                {{ project_total_children() }}
            </div>
            <div id="total-projection-caption">(total children)</div>
        </div>
    </main>
</template>

<style>
:root {
    font-family: Inter, Avenir, Helvetica, Arial, sans-serif;
    font-size: 16px;
    font-weight: 400;
}

main {
    display: flex;
    flex-direction: column;
    align-items: baseline;
}

section {
    display: flex;
    flex-direction: column;
    margin-top: 2em;
    width: 90%;
}

section h2 {
    margin-bottom: 0px;
}

table {
    border-spacing: 0px;
}

th,
td {
    border: 1px solid black;
    padding: 0.25em;
    padding-right: 1em;
}

.incoming-child {
    background-color: hsl(120, 100%, 80%);
}

.outgoing-child {
    background-color: hsl(0, 100%, 80%);
}

input {
    background-color: transparent;
    border: 1px solid black;
    border-radius: 5px;
}

input[type="number"] {
    width: 3em;
}

h2,
h2 input {
    font-size: x-large;
    font-weight: bold;
}

h3 {
    margin-top: 0pt;
    margin-bottom: 0pt;
}

#total-projection-container {
    border: 2px solid black;
    padding: 1em;
    border-radius: 5px;
    align-self: flex-end;
    position: sticky;
    bottom: 1em;
    right: 1em;
    display: flex;
    flex-direction: column;
    align-items: center;
}

#total-projection-content {
    font-size: x-large;
    font-weight: bold;
}

#total-projection-caption {
    font-size: small;
}

.room-header {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: end;
}

.room-header-left {
    display: flex;
    flex-direction: row;
    justify-content: left;
    align-items: end;
}

.age-range {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 1em;
    margin-top: 0.5em;
    margin-bottom: 0.5em;
}

.educator-count {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 1em;
    margin-top: 0.5em;
    margin-bottom: 0.5em;
}

.section-list {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 1em;
    margin-top: 0.5em;
    margin-bottom: 0.5em;
}

.ratios-list {
    display: flex;
    flex-direction: column;
    align-items: start;
}

.new-ratio,
.new-ratio input {
    color: grey;
}

section.new-room,
section.new-room input {
    color: grey;
}

.show-more,
.show-less {
    font-style: italic;
}
</style>
