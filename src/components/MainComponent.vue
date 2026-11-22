<script setup lang="ts">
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

function list_children_by_room(room: Room | undefined): Child[] {
    const current_children = list_children().filter((c) => c.current_section?.room.id == room?.id);
    const incoming_children = list_children().filter(
        (c) => c.transition && c.transition.destination && c.transition.destination.room.id == room?.id,
    );
    return current_children.concat(incoming_children);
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
    return list_rooms()
        .map(project_children_in_room)
        .reduce((acc, x) => acc + x);
}

// ===== DISPLAY FUNCTIONS =====================================================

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

function display_room_name(room: Room | undefined): string {
    const result = room?.name || "";
    return result ? result : "Waiting List";
}

function display_child_name(child: Child): string {
    return `${child.first_name} ${child.last_name}`;
}

function display_birth_date(child: Child): string {
    const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
    return child.birth_date.toLocaleDateString(undefined, options);
}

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
</script>

<template>
    <main>
        <h1>River's Edge Daycare - Projections</h1>
        <p>PROTOTYPE: CHANGES WILL BE LOST WHEN THE APP IS CLOSED</p>
        <section v-for="room in list_rooms_with_waiting_list()" v-bind:key="room?.id">
            <h2>{{ display_room_name(room) }} ({{ project_children_in_room(room) }})</h2>
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Birth</th>
                        <th>Months</th>
                        <th v-if="has_multiple_sections(room)">Section</th>
                        <th colspan="2">Moving</th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="child in list_children_by_room(room).sort((a, b) => sort_children(a, b, room))"
                        :key="child.id"
                        :class="child_css_class(child, room)"
                    >
                        <td>{{ display_child_name(child) }}</td>
                        <td>{{ display_birth_date(child) }}</td>
                        <td>{{ age_in_months(child) }}</td>
                        <!-- TODO: Show age in months -->
                        <td v-if="has_multiple_sections(room)">{{ display_section(child) }}</td>
                        <td>{{ display_transition(child, room) }}</td>
                        <td>{{ display_transition_date(child) }}</td>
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
        <!-- TODO: Allow editing data -->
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
    background-color: #7fff7f;
}

.outgoing-child {
    background-color: #ff7f7f;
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

/* TODO: Distinguish between incoming and outgoing children (red vs green cell background?) */
</style>
