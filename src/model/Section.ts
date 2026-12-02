import { Child } from "./Child";

export class Section {
    id: number;
    name: string;
    children: Array<Child>;

    constructor(id: number, name: string, children: Array<Child>) {
        this.id = id;
        this.name = name;
        this.children = children;
    }
}
