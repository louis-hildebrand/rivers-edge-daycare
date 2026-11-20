class CapacityRule {
    id: number;
    min_age: number;
    max_age: number;
    max_children_per_educator: number;
    room: Room;

    constructor(
        id: number,
        min_age: number,
        max_age: number,
        max_children_per_educator: number,
        room: Room,
    ) {
        this.id = id;
        this.min_age = min_age;
        this.max_age = max_age;
        this.max_children_per_educator = max_children_per_educator;
        this.room = room;
    }
}
