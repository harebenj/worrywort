class RestrictParentWorryDelete < ActiveRecord::Migration[8.1]
  def change
    remove_foreign_key :worries, column: :parent_id
    add_foreign_key :worries, :worries, column: :parent_id, on_delete: :restrict
  end
end
