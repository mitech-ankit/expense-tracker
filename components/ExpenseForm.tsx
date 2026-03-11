"use client";

import { useState, useEffect } from "react";
import {
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  Input,
  Select,
  SelectItem,
  Textarea,
} from "@nextui-org/react";
import { Expense, CATEGORIES, CATEGORY_ICONS } from "@/lib/types";

interface ExpenseFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Expense, "id">) => void;
  expense?: Expense | null;
}

const today = () => new Date().toISOString().split("T")[0];

export function ExpenseForm({
  isOpen,
  onClose,
  onSave,
  expense,
}: ExpenseFormProps) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<Expense["category"]>("Food & Dining");
  const [date, setDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (expense) {
      setTitle(expense.title);
      setAmount(String(expense.amount));
      setCategory(expense.category);
      setDate(expense.date);
      setNotes(expense.notes || "");
    } else {
      setTitle("");
      setAmount("");
      setCategory("Food & Dining");
      setDate(today());
      setNotes("");
    }
    setErrors({});
  }, [expense, isOpen]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = "Title is required";
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0)
      errs.amount = "Enter a valid amount";
    if (!date) errs.date = "Date is required";
    return errs;
  };

  const handleSave = () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSave({
      title: title.trim(),
      amount: parseFloat(Number(amount).toFixed(2)),
      category,
      date,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md" placement="center">
      <ModalContent>
        <ModalHeader className="flex flex-col gap-1">
          {expense ? "Edit Expense" : "Add Expense"}
        </ModalHeader>
        <ModalBody className="gap-4">
          <Input
            label="Title"
            placeholder="e.g. Grocery Shopping"
            value={title}
            onValueChange={setTitle}
            isInvalid={!!errors.title}
            errorMessage={errors.title}
            variant="bordered"
          />
          <Input
            label="Amount ($)"
            placeholder="0.00"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onValueChange={setAmount}
            isInvalid={!!errors.amount}
            errorMessage={errors.amount}
            variant="bordered"
            startContent={
              <span className="text-default-400 text-sm">$</span>
            }
          />
          <Select
            label="Category"
            selectedKeys={[category]}
            onSelectionChange={(keys) => {
              const val = Array.from(keys)[0] as Expense["category"];
              if (val) setCategory(val);
            }}
            variant="bordered"
          >
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat} textValue={cat}>
                <span className="flex items-center gap-2">
                  <span>{CATEGORY_ICONS[cat]}</span>
                  <span>{cat}</span>
                </span>
              </SelectItem>
            ))}
          </Select>
          <Input
            label="Date"
            type="date"
            value={date}
            onValueChange={setDate}
            isInvalid={!!errors.date}
            errorMessage={errors.date}
            variant="bordered"
          />
          <Textarea
            label="Notes (optional)"
            placeholder="Add any additional notes..."
            value={notes}
            onValueChange={setNotes}
            variant="bordered"
            minRows={2}
          />
        </ModalBody>
        <ModalFooter>
          <Button variant="light" onPress={onClose}>
            Cancel
          </Button>
          <Button color="primary" onPress={handleSave}>
            {expense ? "Update" : "Add Expense"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
