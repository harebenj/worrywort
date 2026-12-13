class AddHierarchyAndSchedulingToWorries < ActiveRecord::Migration[8.1]
  def change
    add_reference :worries, :parent, foreign_key: { to_table: :worries, on_delete: :cascade }, null: true, index: true
    add_column :worries, :scheduled_for, :date
    add_column :worries, :notes, :text
    add_column :worries, :action_type, :string

    add_index :worries, [ :user_id, :scheduled_for ]
  end
end
