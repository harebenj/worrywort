class AddInviteFieldsToUsers < ActiveRecord::Migration[8.1]
  def change
    add_column :users, :invite_token_digest, :string
    add_column :users, :invite_expires_at, :datetime
    add_column :users, :invite_accepted_at, :datetime
    add_index :users, :invite_token_digest, unique: true
  end
end
