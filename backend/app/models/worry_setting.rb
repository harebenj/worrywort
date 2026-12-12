class WorrySetting < ApplicationRecord
  TIME_FORMAT_REGEX = /\A([01]\d|2[0-3]):[0-5]\d\z/

  belongs_to :user

  validates :user_id, uniqueness: true
  validates :worry_time, presence: true, format: {
    with: TIME_FORMAT_REGEX,
    message: "must be in 24-hour HH:MM format"
  }
  validates :worry_duration_minutes, numericality: {
    only_integer: true,
    greater_than_or_equal_to: 1,
    less_than_or_equal_to: 180
  }
end
