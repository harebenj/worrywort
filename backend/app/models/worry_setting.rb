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
  validate :valid_timezone

  def time_zone_object
    ActiveSupport::TimeZone[timezone] || ActiveSupport::TimeZone["UTC"]
  end

  def due_for_notification?(now = Time.current)
    return false unless push_enabled?

    tz = time_zone_object
    local_now = now.in_time_zone(tz)
    local_today = local_now.to_date
    return false if last_notified_on == local_today

    hours, minutes = worry_time.split(":").map(&:to_i)
    window_start = tz.local(local_today.year, local_today.month, local_today.day, hours, minutes, 0)
    window_end = window_start + worry_duration_minutes.minutes

    local_now >= window_start && local_now < window_end
  end

  private

  def valid_timezone
    return if timezone.present? && (ActiveSupport::TimeZone[timezone].present? || TZInfo::Timezone.get(timezone))
  rescue TZInfo::InvalidTimezoneIdentifier
    errors.add(:timezone, "is not a valid IANA timezone")
  end
end
