import { Room } from "./Room";

export class Section {
    id: number;
    name: string;
    room: Room;

    constructor(id: number, name: string, room: Room) {
        this.id = id;
        this.name = name;
        this.room = room;
    }
}
