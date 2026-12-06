export class Transition {
    educator_approved: boolean;
    parent_approved: boolean;
    /** The child's birth date, in YYYY-mm-dd format.
     */
    planned_date_str: string;
    /** The unique identifiers of the section the child is currently in and the
     * section the child is moving to. If the child is not going anywhere, the
     * two will be identical.
     */
    source_dest_id: [number, number];

    constructor(
        educator_approved: boolean,
        parent_approved: boolean,
        planned_date: Date,
        source_id: number,
        destination_id: number,
    ) {
        this.educator_approved = educator_approved;
        this.parent_approved = parent_approved;
        this.planned_date_str = planned_date.toISOString().split("T")[0];
        this.source_dest_id = [source_id, destination_id];
    }

    get planned_date(): Date {
        return new Date(Date.parse(this.planned_date_str));
    }

    get source_id(): number {
        return this.source_dest_id[0];
    }

    get destination_id(): number {
        return this.source_dest_id[1];
    }
}
