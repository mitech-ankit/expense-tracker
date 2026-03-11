"use client";

import {
  Card,
  CardBody,
  Chip,
  Button,
  Dropdown,
  DropdownTrigger,
  DropdownMenu,
  DropdownItem,
} from "@nextui-org/react";
import { Expense, CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/types";

interface ExpenseCardProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpenseCard({ expense, onEdit, onDelete }: ExpenseCardProps) {
  const color = CATEGORY_COLORS[expense.category];
  const icon = CATEGORY_ICONS[expense.category];

  return (
    <Card className="w-full" shadow="sm">
      <CardBody className="flex flex-row items-center gap-4 px-4 py-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
          style={{ backgroundColor: `${color}22`, border: `2px solid ${color}44` }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{expense.title}</p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <Chip
              size="sm"
              variant="flat"
              style={{
                backgroundColor: `${color}22`,
                color: color,
                borderColor: `${color}44`,
              }}
            >
              {expense.category}
            </Chip>
            <span className="text-xs text-default-400">
              {new Date(expense.date + "T00:00:00").toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </div>
          {expense.notes && (
            <p className="text-xs text-default-400 mt-1 truncate">{expense.notes}</p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="font-bold text-lg text-danger">
            ${expense.amount.toFixed(2)}
          </span>
          <Dropdown>
            <DropdownTrigger>
              <Button isIconOnly size="sm" variant="light" className="text-default-400">
                ⋮
              </Button>
            </DropdownTrigger>
            <DropdownMenu>
              <DropdownItem key="edit" onPress={() => onEdit(expense)}>
                Edit
              </DropdownItem>
              <DropdownItem
                key="delete"
                className="text-danger"
                color="danger"
                onPress={() => onDelete(expense.id)}
              >
                Delete
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
      </CardBody>
    </Card>
  );
}
