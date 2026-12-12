module Api
  class PushSubscriptionsController < ApplicationController
    def index
      render json: {
        vapid_public_key: WorryPushService.public_key,
        subscription_count: current_user.push_subscriptions.count
      }
    end

    def create
      attrs = subscription_params
      subscription = PushSubscription.find_or_initialize_by(endpoint: attrs[:endpoint])
      subscription.assign_attributes(
        user: current_user,
        p256dh: attrs[:p256dh],
        auth: attrs[:auth],
        user_agent: request.user_agent&.slice(0, 255)
      )

      if subscription.save
        render json: {
          subscribed: true,
          subscription_count: current_user.push_subscriptions.count
        }, status: :created
      else
        render json: { errors: subscription.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      scope = current_user.push_subscriptions
      if params[:endpoint].present?
        scope.where(endpoint: params[:endpoint]).destroy_all
      else
        scope.destroy_all
      end
      head :no_content
    end

    def test
      if WorryPushService.vapid_config.nil?
        render json: { errors: [ "VAPID push keys are not configured on the server" ] }, status: :unprocessable_entity
        return
      end

      if current_user.push_subscriptions.empty?
        render json: { errors: [ "No push subscriptions registered for this account yet" ] }, status: :unprocessable_entity
        return
      end

      sent = WorryPushService.send_test_notification(current_user)
      if sent.positive?
        render json: { sent: sent }
      else
        render json: { errors: [ "Push delivery failed; try re-enabling notifications on this device" ] }, status: :unprocessable_entity
      end
    end

    private

    def subscription_params
      params.require(:subscription).permit(:endpoint, :p256dh, :auth)
    end
  end
end
