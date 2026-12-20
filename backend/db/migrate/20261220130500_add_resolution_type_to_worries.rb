class AddResolutionTypeToWorries < ActiveRecord::Migration[8.1]
  def up
    add_column :worries, :resolution_type, :string

    execute <<~SQL.squish
      UPDATE worries
      SET resolution_type = 'resolved'
      WHERE status = 'completed' AND resolution_type IS NULL
    SQL
  end

  def down
    remove_column :worries, :resolution_type
  end
end
