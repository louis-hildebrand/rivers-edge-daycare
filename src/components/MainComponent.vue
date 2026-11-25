<script setup lang="ts">
import { ref } from "vue";
import { list_rooms, list_children, list_sections } from "../persistence/dummy";
import { Child } from "../model/Child";
import { Room } from "../model/Room";
import { Section } from "../model/Section";

// ===== CONTROLLER ============================================================
// TODO: Move this to the backend?
// TODO: Write unit tests
// TODO: Using undefined to represent rooms is probably a bad idea (ambiguity between waiting list and outgoing list?)

enum TransitionType {
    None,
    In,
    Out,
}

function list_rooms_with_waiting_list(): (Room | undefined)[] {
    return [undefined, ...list_rooms()];
}

function has_multiple_sections(room: Room | undefined): boolean {
    const section_count = list_sections().filter((s) => s.room.id == room?.id).length;
    return section_count > 1;
}

function age_in_months(child: Child): number {
    const today = new Date();
    const birth = child.birth_date;
    const yearDiff = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    // TODO: I should consider the day of the month too
    return 12 * yearDiff + monthDiff;
}

function transition_type(child: Child, room: Room | undefined): TransitionType {
    if (!child.transition) {
        // Not going anywhere
        return TransitionType.None;
    }
    if (!child.transition.destination) {
        // Leaving daycare
        return TransitionType.Out;
    }
    if (child.transition.destination.room.id == room?.id) {
        return TransitionType.In;
    }
    if (child.current_section?.room.id == room?.id) {
        return TransitionType.Out;
    }
    throw new Error(`child ${child} is unrelated to room ${room}`);
}

function project_children_in_room(room: Room | undefined): number {
    return list_children_by_room(room).filter((c) => {
        const tt = transition_type(c, room);
        switch (tt) {
            case TransitionType.None:
            case TransitionType.In:
                return true;
            case TransitionType.Out:
                return false;
        }
    }).length;
}

function project_total_children(): number {
    return all_rooms.value.map(project_children_in_room).reduce((acc, x) => acc + x);
}

// ===== DISPLAY FUNCTIONS =====================================================

function display_section(child: Child): string {
    if (!child.current_section) {
        return "";
    }
    if (!child.current_section.name) {
        return "";
    }
    return child.current_section.name;
}

function display_room_and_section(section: Section | undefined): string {
    if (!section) {
        return "Waiting List";
    }
    const room = section.room;
    const room_name = `${room.name}`;
    return has_multiple_sections(room) ? room_name + ` (${section.name})` : room_name;
}

function display_transition(child: Child, room: Room | undefined): string {
    if (!child.transition) {
        return "-";
    }
    if (!child.transition.destination) {
        return "Out of Daycare";
    }
    if (child.transition.destination.room.id == room?.id) {
        return `From ${display_room_and_section(child.current_section)}`;
    } else {
        return `To ${display_room_and_section(child.transition.destination)}`;
    }
}

function display_transition_date(child: Child): string {
    const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
    if (!child.transition) {
        return "-";
    }
    return child.transition.planned_date.toLocaleDateString(undefined, options);
}

function child_css_class(child: Child, room: Room | undefined): string {
    const type = transition_type(child, room);
    switch (type) {
        case TransitionType.In:
            return "incoming-child";
        case TransitionType.Out:
            return "outgoing-child";
        case TransitionType.None:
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

// ===== REACTIVE STATE ========================================================
const all_rooms = ref(list_rooms_with_waiting_list());
const all_children = ref(list_children());
const new_child = ref(init_new_child());

function sort_transition_type(a: TransitionType, b: TransitionType): number {
    const order = [TransitionType.None, TransitionType.In, TransitionType.Out];
    return order.indexOf(a) - order.indexOf(b);
}

function sort_children(a: Child, b: Child, room: Room | undefined): number {
    const tt_order = sort_transition_type(transition_type(a, room), transition_type(b, room));
    if (tt_order != 0) {
        return tt_order;
    }
    return a.birth_date.getDate() - b.birth_date.getDate();
}

function list_children_by_room(room: Room | undefined): Child[] {
    const current_children = all_children.value.filter((c) => c.current_section?.room.id == room?.id);
    const incoming_children = all_children.value.filter(
        (c) => c.transition && c.transition.destination && c.transition.destination.room.id == room?.id,
    );
    return current_children.concat(incoming_children).sort((a, b) => sort_children(a, b, room));
}

function init_new_child(): Child {
    return new Child(-1, "", "", new Date());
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
    // TODO: Also save in backend
    all_children.value.push(new_child.value);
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
                        v-for="child in list_children_by_room(room)"
                        :key="child.id"
                        :class="child_css_class(child, room)"
                    >
                        <td><input type="text" v-model="child.first_name" /></td>
                        <td><input type="text" v-model="child.last_name" /></td>
                        <!-- TODO: Use a fancier date picker (e.g., from Bootstrap Vue)? -->
                        <td><input type="date" v-model="child.birth_date_str" :max="today_yyyy_mm_dd()" /></td>
                        <td>{{ age_in_months(child) }}</td>
                        <!-- TODO: Allow editing sections -->
                        <td v-if="has_multiple_sections(room)">{{ display_section(child) }}</td>
                        <!-- TODO: Allow editing transition destination -->
                        <td>{{ display_transition(child, room) }}</td>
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
