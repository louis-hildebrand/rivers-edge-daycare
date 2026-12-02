<script setup lang="ts">
import { ref } from "vue";
import { list_rooms } from "../persistence/dummy";
import { Child } from "../model/Child";
import { Room } from "../model/Room";
import { Section } from "../model/Section";
import { Transition } from "../model/Transition";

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
        console.debug(all_rooms.value);
        throw Error(`section not found: ${section_id}`);
    }
    return result;
}

function project_children_in_room(room: Room): number {
    // TODO: Make sure not to double-count children who are changing section but not changing room
    return list_children_by_room(room).filter(([c]) => {
        const tt = transition_type(c.transition, room);
        switch (tt) {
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

function display_transition(transition: Transition | undefined): string {
    if (!transition) {
        return "-";
    }
    const [source_room, source_sec] = look_up_section(transition.source_id);
    const [dest_room, dest_sec] = look_up_section(transition.destination_id);
    const from = display_room_and_section(source_room, source_sec);
    const to = display_room_and_section(dest_room, dest_sec);
    return `${from} --> ${to}`;
}

function display_transition_date(child: Child): string {
    const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
    if (!child.transition) {
        return "-";
    }
    return child.transition.planned_date.toLocaleDateString(undefined, options);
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

function is_waiting_room(room: Room | undefined): boolean {
    return room === undefined;
}

function today_yyyy_mm_dd(): string {
    const options: Intl.DateTimeFormatOptions = { year: "numeric", month: "2-digit", day: "2-digit" };
    return new Date().toLocaleDateString(undefined, options);
}

function transition_type_order(tt: TransitionType): number {
    switch (tt) {
        case TransitionType.None:
        case TransitionType.SameRoom:
            return 0;
        case TransitionType.In:
            return 1;
        case TransitionType.Out:
            return 2;
    }
}

function sort_transition_type(a: TransitionType, b: TransitionType): number {
    return transition_type_order(a) - transition_type_order(b);
}

function sort_children(a: Child, b: Child, current_room: Room): number {
    // First, sort by whether they're staying, incoming, or leaving
    const tt_order = sort_transition_type(
        transition_type(a.transition, current_room),
        transition_type(b.transition, current_room),
    );
    if (tt_order != 0) {
        return tt_order;
    }
    // Next, sort by birth date (oldest to youngest)
    return a.birth_date.getDate() - b.birth_date.getDate();
}

// ===== REACTIVE STATE ========================================================
const all_rooms = ref(list_rooms());

function list_children_by_room(room: Room): Array<[Child, Section]> {
    const section_ids_here = new Set(room.sections.map((s) => s.id));
    const current_children = room.sections.flatMap((s) => s.children.map<[Child, Section]>((c) => [c, s]));
    const incoming_children = all_rooms.value
        .filter((r) => r.id != room.id)
        .flatMap((r) =>
            r.sections.flatMap((s) =>
                s.children
                    .filter((c) => c.transition && section_ids_here.has(c.transition?.destination_id))
                    .map<[Child, Section]>((c) => [c, s]),
            ),
        );
    return current_children.concat(incoming_children).sort(([a], [b]) => sort_children(a, b, room));
}

// ===== REACTIVE STATE: NEW CHILD =============================================
const new_child = ref(init_new_child());

function init_new_child(): Child {
    return new Child(-1, "", "", new Date(), undefined);
}

function is_new_child_valid(): boolean {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    console.log(`new_child.birth_date: ${new_child.value.birth_date}`);
    return (
        !!new_child.value.first_name &&
        !!new_child.value.last_name &&
        // TODO: Test that this works as expected
        new_child.value.birth_date.getTime() <= yesterday.getTime()
    );
}

function save_new_child() {
    const waitlist = all_rooms.value.find((r) => r.is_waitlist);
    if (!waitlist) {
        throw Error("no waitlist found");
    }
    if (waitlist.sections.length == 0) {
        throw Error("waitlist has no sections");
    }
    const waitlist_sec = waitlist.sections[0];

    // TODO: First save in backend, to get a unique ID
    waitlist_sec.children.push(new_child.value);

    new_child.value = init_new_child();
}
</script>

<template>
    <main>
        <!-- TODO: Also show approvals for transitions -->
        <h1>River's Edge Daycare - Projections</h1>
        <p>PROTOTYPE: CHANGES WILL BE LOST WHEN THE APP IS CLOSED</p>
        <section v-for="room in all_rooms" v-bind:key="room?.id">
            <h2>
                <span v-if="is_waiting_room(room)"><input value="Waiting List" disabled="true" /></span>
                <span v-else><input v-model="room!.name" /></span>
                ({{ project_children_in_room(room) }})
            </h2>
            <table>
                <thead>
                    <tr>
                        <th colspan="2">Name</th>
                        <th>Birth</th>
                        <th>Months</th>
                        <th v-if="has_multiple_sections(room)">Section</th>
                        <th colspan="2">Moving</th>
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
                        <!-- TODO: Allow editing sections? Or just do that via regular transitions? -->
                        <td v-if="has_multiple_sections(room)">{{ section.name }}</td>
                        <!-- TODO: Allow editing transition destination -->
                        <td>{{ display_transition(child.transition) }}</td>
                        <!-- TODO: Allow editing transition date -->
                        <td>{{ display_transition_date(child) }}</td>
                        <td></td>
                    </tr>
                    <tr v-if="is_waiting_room(room)">
                        <td><input type="text" v-model="new_child.first_name" placeholder="first name" /></td>
                        <td><input type="text" v-model="new_child.last_name" placeholder="first name" /></td>
                        <td><input type="date" v-model="new_child.birth_date_str" :max="today_yyyy_mm_dd()" /></td>
                        <td>{{ age_in_months(new_child) }}</td>
                        <td v-if="has_multiple_sections(room)"></td>
                        <!-- TODO: transition-related cells? -->
                        <td></td>
                        <td></td>
                        <td><button @click="save_new_child()" :disabled="!is_new_child_valid()">Add</button></td>
                    </tr>
                </tbody>
            </table>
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
    margin-top: 2em;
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
    border: transparent;
}

/* TODO: Somehow visually hint at which cells are editable? */
h2,
h2 input {
    font-size: x-large;
    font-weight: bold;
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
</style>
