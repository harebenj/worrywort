class AddIntensityRatingsToWorries < ActiveRecord::Migration[8.1]
  def change
    add_column :worries, :initial_intensity, :integer
    add_column :worries, :review_intensity, :integer
  end
end
