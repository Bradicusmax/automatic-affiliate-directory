import React from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { ArrowUp, ArrowDown, GripVertical, X } from "lucide-react";
import "./order.css";

export function ProductOrder({
  items,
  order = [],
  change,
  remove,
  Mark,
  automatic,
}) {
  function move(from, to) {
    if (from === to || to < 0 || to >= items.length) return;
    const ids = items.map((x) => x.id),
      visible = new Set(ids);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    // Preserve the positions of temporarily filtered items.
    let index = 0;
    const kept = order.map((id) => (visible.has(id) ? ids[index++] : id));
    change([...kept, ...ids.slice(index)]);
  }
  return (
    <div className="product-order">
      {items.length > 0 && (
        <DragDropContext
          onDragEnd={({ source, destination }) => {
            if (destination) move(source.index, destination.index);
          }}
        >
          <Droppable droppableId="widget-order">
            {(drop) => (
              <div
                ref={drop.innerRef}
                {...drop.droppableProps}
                className="order-list"
              >
                {items.map((r, i) => (
                  <Draggable key={r.id} draggableId={r.id} index={i}>
                    {(drag, snapshot) => (
                      <div
                        ref={drag.innerRef}
                        {...drag.draggableProps}
                        className={
                          "order-row" + (snapshot.isDragging ? " moving" : "")
                        }
                      >
                        <span
                          {...drag.dragHandleProps}
                          aria-label={"Drag " + r.name}
                        >
                          <GripVertical />
                        </span>
                        <small>{i + 1}</small>
                        <Mark r={r} size={31} />
                        <strong title={r.name}>{r.name}</strong>
                        {automatic(r.id) && <em>Auto-added</em>}
                        <button
                          type="button"
                          aria-label={"Move " + r.name + " up"}
                          disabled={!i}
                          onClick={() => move(i, i - 1)}
                        >
                          <ArrowUp />
                        </button>
                        <button
                          type="button"
                          aria-label={"Move " + r.name + " down"}
                          disabled={i === items.length - 1}
                          onClick={() => move(i, i + 1)}
                        >
                          <ArrowDown />
                        </button>
                        <button
                          type="button"
                          aria-label={"Remove " + r.name + " from widget"}
                          onClick={() => remove(r.id)}
                        >
                          <X />
                        </button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {drop.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}
      {order.length > 0 && (
        <button
          className="reset-order"
          type="button"
          onClick={() => change([])}
        >
          Reset to directory order
        </button>
      )}
    </div>
  );
}
