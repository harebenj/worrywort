class AddUserToWorriesAndSettings < ActiveRecord::Migration[8.1]
  def up
    add_reference :worries, :user, foreign_key: true, null: true
    add_reference :worry_settings, :user, foreign_key: true, null: true, index: { unique: true }

    # Backfill any existing rows if migrating a pre-auth database
    if Worry.where(user_id: nil).exists? || WorrySetting.where(user_id: nil).exists?
      email = ENV.fetch("INITIAL_ADMIN_EMAIL") do
        raise "Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD before migrating existing data."
      end
      password = ENV.fetch("INITIAL_ADMIN_PASSWORD") do
        raise "Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD before migrating existing data."
      end

      owner = User.find_or_create_by!(email: email) do |user|
        user.name = ENV.fetch("INITIAL_ADMIN_NAME", "Admin User")
        user.admin = true
        user.password = password
      end

      Worry.where(user_id: nil).update_all(user_id: owner.id)

      # Ensure only one settings row belongs to the owner if multiple existed
      first_setting = WorrySetting.where(user_id: nil).order(:id).first
      if first_setting
        first_setting.update_columns(user_id: owner.id)
        WorrySetting.where(user_id: nil).delete_all
      end
    end

    change_column_null :worries, :user_id, false
    change_column_null :worry_settings, :user_id, false
  end

  def down
    remove_reference :worry_settings, :user, foreign_key: true
    remove_reference :worries, :user, foreign_key: true
  end
end
